# issue-auto-close-stale

Automatically close stale issues after a period of inactivity.

## Usage

```yaml
- uses: ollieb89/issue-auto-close-stale@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    stale-days: 30
    stale-label: 'stale'
```

## Part of the Revenue Builder Suite
Built by [Revenue Builder](https://github.com/ollieb89)
