# AWS Account Monitor

A Visual Studio Code extension that displays your current AWS account information in the status bar, helping you stay aware of which AWS account you're working with at all times.

## Features

- **Status Bar Display**: Shows current AWS account ID and alias (if available) in the VS Code status bar
- **Real-time Updates**: Automatically refreshes account information at configurable intervals
- **Identity Information**: Displays your AWS IAM user or role on hover
- **Quick Refresh**: Click the status bar item to manually refresh the account information
- **Visual Indicators**: Uses cloud icons to indicate connection status

## Requirements

- [AWS CLI](https://aws.amazon.com/cli/) installed and configured
- Valid AWS credentials (via environment variables, `~/.aws/credentials`, IAM role, etc.)
- AWS CLI must be available in your system PATH

## Installation

1. Download the `.vsix` file from the releases page
2. In VS Code, go to Extensions view (Ctrl+Shift+X / Cmd+Shift+X)
3. Click the "..." menu and select "Install from VSIX..."
4. Select the downloaded `.vsix` file

## Usage

Once installed and activated, the extension will automatically:

1. Detect your AWS credentials using the AWS CLI
2. Display your account information in the status bar (bottom-left)
3. Refresh the information periodically

### Status Bar Display Formats

- **With account alias**: `☁️ AWS: my-account`
- **Without alias**: `☁️ AWS: 1234...9012`
- **Not connected**: `AWS: Not connected`

### Commands

- **Refresh AWS Account**: Manually refresh account information (click the status bar item)

## Extension Settings

This extension contributes the following settings:

- `awsAccountMonitor.refreshInterval`: Refresh interval in seconds (default: `30`, minimum: `10`)
- `awsAccountMonitor.showAccountName`: Show account alias/name if available (default: `true`)

### Configuration Example

```json
{
  "awsAccountMonitor.refreshInterval": 60,
  "awsAccountMonitor.showAccountName": true
}
```

## How It Works

The extension uses the AWS CLI to fetch account information:

1. Runs `aws sts get-caller-identity` to get your account ID and ARN
2. Attempts to fetch the account alias via `aws iam list-account-aliases`
3. Falls back to `aws account get-account-information` if needed
4. Updates the status bar with the retrieved information

## Troubleshooting

### "AWS: Not connected" message

This means the extension couldn't retrieve your AWS account information. Common causes:

- AWS CLI is not installed or not in your PATH
- No AWS credentials are configured
- Current credentials have expired
- Network connectivity issues

**Solutions:**

1. Verify AWS CLI is installed: `aws --version`
2. Check your credentials: `aws sts get-caller-identity`
3. Configure AWS CLI: `aws configure`
4. Check your AWS SSO session if using SSO: `aws sso login`

### Slow performance

If the status bar updates are slow:

1. Increase the refresh interval in settings
2. Check your network connection to AWS
3. Verify AWS CLI is functioning correctly

## Security Considerations

- This extension only **reads** AWS account information
- No AWS credentials are stored or transmitted by this extension
- The extension relies on AWS CLI's existing credential management
- All AWS API calls are read-only (STS GetCallerIdentity, IAM ListAccountAliases)

## Known Limitations

- Requires AWS CLI to be installed (does not use AWS SDK directly)
- Account alias may not be available for all accounts
- Minimum refresh interval is 10 seconds to avoid rate limiting
