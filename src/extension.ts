import * as vscode from "vscode";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// AWS account info interface
interface AwsAccountInfo {
    accountId: string;
    alias?: string;
    userArn?: string;
}

let statusBarItem: vscode.StatusBarItem;
let refreshTimer: NodeJS.Timeout | undefined;

export function activate(context: vscode.ExtensionContext) {
    // Create status bar item (left side, low priority)
    statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Left,
        100
    );
    statusBarItem.command = "awsAccountMonitor.refresh";
    context.subscriptions.push(statusBarItem);

    // Register refresh command
    const refreshCommand = vscode.commands.registerCommand(
        "awsAccountMonitor.refresh",
        async () => {
            await updateAwsAccount();
        }
    );
    context.subscriptions.push(refreshCommand);

    // Register manual refresh command
    const manualRefreshCommand = vscode.commands.registerCommand(
        "awsAccountMonitor.manualRefresh",
        async () => {
            await updateAwsAccount();
            vscode.window.showInformationMessage("AWS account info refreshed");
        }
    );
    context.subscriptions.push(manualRefreshCommand);

    // Initial update
    updateAwsAccount();

    // Set up periodic refresh
    startRefreshTimer();

    // Listen for configuration changes
    const configChangeDisposable = vscode.workspace.onDidChangeConfiguration(
        (e) => {
            if (e.affectsConfiguration("awsAccountMonitor")) {
                startRefreshTimer();
            }
        }
    );
    context.subscriptions.push(configChangeDisposable);
}

function startRefreshTimer() {
    // Clear existing timer
    if (refreshTimer) {
        clearInterval(refreshTimer);
    }

    const config = vscode.workspace.getConfiguration("awsAccountMonitor");
    const intervalSeconds = config.get<number>("refreshInterval", 30);

    // Set new timer (minimum 10 seconds to avoid hammering AWS)
    const intervalMs = Math.max(intervalSeconds, 10) * 1000;
    refreshTimer = setInterval(updateAwsAccount, intervalMs);
}

async function updateAwsAccount() {
    try {
        const accountInfo = await getAwsAccountInfo();
        updateStatusBar(accountInfo);
    } catch (error) {
        statusBarItem.text = "$(cloud-off) AWS: Not connected";
        statusBarItem.tooltip = "AWS CLI not configured or no active session";
        statusBarItem.show();
    }
}

async function getAwsAccountInfo(): Promise<AwsAccountInfo> {
    // Get account ID and ARN from STS
    const { stdout: stsOutput } = await execAsync(
        "aws sts get-caller-identity --output json",
        { timeout: 10000 }
    );
    const stsData = JSON.parse(stsOutput);

    const accountId: string = stsData.Account;
    const userArn: string = stsData.Arn;

    // Try to get account alias (may fail if no alias set)
    let alias: string | undefined;
    try {
        const { stdout: aliasOutput } = await execAsync(
            "aws iam list-account-aliases --output json",
            { timeout: 5000 }
        );
        const aliasData = JSON.parse(aliasOutput);
        if (aliasData.AccountAliases && aliasData.AccountAliases.length > 0) {
            alias = aliasData.AccountAliases[0];
        }
    } catch {
        // No alias set - this is fine
    }

    // Try alternative: aws account get-account-information (newer API)
    if (!alias) {
        try {
            const { stdout: accountInfoOutput } = await execAsync(
                "aws account get-account-information --output json",
                { timeout: 5000 }
            );
            const accountData = JSON.parse(accountInfoOutput);
            if (accountData.AccountName) {
                alias = accountData.AccountName;
            }
        } catch {
            // Account API not available or no permissions
        }
    }

    return { accountId, alias, userArn };
}

function updateStatusBar(info: AwsAccountInfo) {
    const config = vscode.workspace.getConfiguration("awsAccountMonitor");
    const showName = config.get<boolean>("showAccountName", true);

    // Format: AWS: alias (123456789012) or just AWS: 123456789012
    let displayText: string;
    let tooltip: string;

    if (showName && info.alias) {
        displayText = `$(cloud) AWS: ${info.alias}`;
        tooltip = `Account: ${info.alias}\nID: ${info.accountId}`;
    } else {
        // Shorten ID for display: 1234...9012
        const shortId =
            info.accountId.slice(0, 4) + "..." + info.accountId.slice(-4);
        displayText = `$(cloud) AWS: ${shortId}`;
        tooltip = `Account ID: ${info.accountId}`;
    }

    if (info.userArn) {
        // Extract role/user name from ARN
        const arnParts = info.userArn.split("/");
        const identity = arnParts[arnParts.length - 1];
        tooltip += `\nIdentity: ${identity}`;
    }

    statusBarItem.text = displayText;
    statusBarItem.tooltip = tooltip;
    statusBarItem.show();
}

export function deactivate() {
    if (refreshTimer) {
        clearInterval(refreshTimer);
    }
}