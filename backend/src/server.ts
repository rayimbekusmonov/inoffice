import { app } from "./app";
import { env } from "./config/env";
import { scheduleAbsentCron } from "./jobs/absentCron";

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`🚀 Attendance backend ${env.port}-portda ishga tushdi (${env.nodeEnv})`);
  scheduleAbsentCron();
});
