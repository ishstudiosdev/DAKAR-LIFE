import { jobs } from "./data";
import { careerForJob, salaryFor } from "./careers";

/**
 * Salary for a job by name. Falls back to the first (lowest-tier) job's pay
 * if the name doesn't match anything — covers an unset or stale `player.job`
 * rather than passing NaN/undefined to `earn`.
 */
export function getJobSalary(jobName: string, careerXp = 0, performance = 50): number {
  const path = careerForJob(jobName);
  if (path) return salaryFor(path, careerXp, performance);
  const job = jobs.find((j) => j.name === jobName);
  return job ? job.pay : jobs[0].pay;
}
