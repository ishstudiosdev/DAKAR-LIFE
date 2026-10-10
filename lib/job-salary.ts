import { jobs } from "./data";

/**
 * Salary for a job by name. Falls back to the first (lowest-tier) job's pay
 * if the name doesn't match anything — covers an unset or stale `player.job`
 * rather than passing NaN/undefined to `earn`.
 */
export function getJobSalary(jobName: string): number {
  const job = jobs.find((j) => j.name === jobName);
  return job ? job.pay : jobs[0].pay;
}
