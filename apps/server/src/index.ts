import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createAppContext } from "./app-context.js";
import { createAskRouter } from "./routes/ask.js";
import { createKnowledgeRouter } from "./routes/knowledge.js";
import { createHealthRouter } from "./routes/health.js";

const ctx = createAppContext();

const app = express();
app.use(helmet());
app.use(
  cors({
    origin:
      ctx.env.NODE_ENV === "development"
        ? true
        : process.env.WEB_ORIGIN ?? false,
  }),
);
app.use(express.json({ limit: "32kb" }));

app.use(createHealthRouter(ctx.pool));
app.use(createKnowledgeRouter(ctx));
app.use(createAskRouter(ctx));

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ error: "internal_error" });
  },
);

const server = app.listen(ctx.env.PORT, () => {
  console.log(`@ska/server listening on port ${ctx.env.PORT}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${ctx.env.PORT} is already in use. Another @ska/server is probably still running.`,
    );
    console.error(
      "Use that instance for curl tests, or free the port (e.g. fuser -k 4000/tcp) and run npm run dev again.",
    );
    process.exit(1);
  }
  throw err;
});