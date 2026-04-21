import { Router, type IRouter } from "express";
import healthRouter from "./health";
import earthquakesRouter from "./earthquakes";
import alertsRouter from "./alerts";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(earthquakesRouter);
router.use(alertsRouter);
router.use(aiRouter);

export default router;
