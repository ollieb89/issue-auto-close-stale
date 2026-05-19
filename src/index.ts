import * as core from '@actions/core';
import * as github from '@actions/github';

async function run() {
  try {
    const token = core.getInput('github-token', { required: true });
    const staleDays = parseInt(core.getInput('stale-days') || '30', 10);
    const staleLabel = core.getInput('stale-label') || 'stale';
    const closeMessage = core.getInput('close-message') || 'This issue has been automatically closed because it has not had recent activity.';

    const octokit = github.getOctokit(token);
    const { owner, repo } = github.context.repo;

    const staleDate = new Date();
    staleDate.setDate(staleDate.getDate() - staleDays);

    const q = `repo:${owner}/${repo} is:issue is:open label:${staleLabel} updated:<${staleDate.toISOString().split('T')[0]}`;
    
    const { data: issues } = await octokit.rest.search.issuesAndPullRequests({
      q,
      sort: 'updated',
      order: 'asc'
    });

    core.info(`Found ${issues.items.length} stale issues to close.`);

    for (const issue of issues.items) {
      core.info(`Closing issue #${issue.number}`);
      
      await octokit.rest.issues.createComment({
        owner,
        repo,
        issue_number: issue.number,
        body: closeMessage
      });

      await octokit.rest.issues.update({
        owner,
        repo,
        issue_number: issue.number,
        state: 'closed'
      });
    }
  } catch (error) {
    if (error instanceof Error) core.setFailed(error.message);
  }
}

run();
