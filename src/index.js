"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const core = __importStar(require("@actions/core"));
const github = __importStar(require("@actions/github"));
async function run() {
    try {
        const token = core.getInput('github-token', { required: true });
        const daysBeforeStale = parseInt(core.getInput('days-before-stale'), 10);
        const daysBeforeClose = parseInt(core.getInput('days-before-close'), 10);
        const staleMessage = core.getInput('stale-issue-message');
        const closeMessage = core.getInput('close-issue-message');
        const staleLabel = core.getInput('stale-issue-label');
        const exemptLabels = core.getInput('exempt-issue-labels').split(',').map(s => s.trim()).filter(s => s !== '');
        const exemptMilestones = core.getInput('exempt-milestones') === 'true';
        const operationsPerRun = parseInt(core.getInput('operations-per-run'), 10);
        const dryRun = core.getInput('dry-run') === 'true';
        const octokit = github.getOctokit(token);
        const { owner, repo } = github.context.repo;
        core.info(`Running stale check on ${owner}/${repo}...`);
        const now = new Date();
        let operationsCount = 0;
        // Fetch open issues
        const { data: issues } = await octokit.rest.issues.listForRepo({
            owner,
            repo,
            state: 'open',
            sort: 'updated',
            direction: 'asc',
            per_page: 100
        });
        for (const issue of issues) {
            if (operationsCount >= operationsPerRun) {
                core.info('Reached maximum operations per run.');
                break;
            }
            if (issue.pull_request)
                continue; // Skip PRs for now, focus on issues
            const issueLabels = issue.labels.map((l) => typeof l === 'string' ? l : l.name);
            // Check exemptions
            if (exemptLabels.some(l => issueLabels.includes(l))) {
                core.debug(`Issue #${issue.number} is exempt due to labels.`);
                continue;
            }
            if (exemptMilestones && issue.milestone) {
                core.debug(`Issue #${issue.number} is exempt due to milestone.`);
                continue;
            }
            const lastUpdated = new Date(issue.updated_at);
            const diffInDays = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
            const isStale = issueLabels.includes(staleLabel);
            if (isStale) {
                if (diffInDays >= daysBeforeClose) {
                    core.info(`Closing stale issue #${issue.number}`);
                    if (!dryRun) {
                        if (closeMessage) {
                            await octokit.rest.issues.createComment({
                                owner,
                                repo,
                                issue_number: issue.number,
                                body: closeMessage
                            });
                        }
                        await octokit.rest.issues.update({
                            owner,
                            repo,
                            issue_number: issue.number,
                            state: 'closed'
                        });
                    }
                    operationsCount++;
                }
            }
            else {
                if (diffInDays >= daysBeforeStale) {
                    core.info(`Marking issue #${issue.number} as stale`);
                    if (!dryRun) {
                        await octokit.rest.issues.addLabels({
                            owner,
                            repo,
                            issue_number: issue.number,
                            labels: [staleLabel]
                        });
                        if (staleMessage) {
                            await octokit.rest.issues.createComment({
                                owner,
                                repo,
                                issue_number: issue.number,
                                body: staleMessage
                            });
                        }
                    }
                    operationsCount++;
                }
            }
        }
        core.info(`Completed stale check. Total operations: ${operationsCount}`);
    }
    catch (error) {
        core.setFailed(error.message);
    }
}
run();
//# sourceMappingURL=index.js.map