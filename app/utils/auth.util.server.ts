import { logger } from "@navikt/pino-logger";
import { getToken, requestOboToken, validateToken } from "@navikt/oasis";
import { getEnv } from "~/utils/env.utils";

export async function getDPInntektOboToken(request: Request) {
  if (getEnv("IS_LOCALHOST") === "true") {
    return process.env.DP_INNTEKT_API_TOKEN || "";
  }

  const audience = getEnv("DP_INNTEKT_API_AUDIENCE");
  return await getOnBehalfOfToken(request, audience);
}

export async function getOnBehalfOfToken(request: Request, audience: string): Promise<string> {
  const token = getToken(request);
  if (!token) {
    logger.error("Missing token");

    throw new Error("Missing token");
  }

  const validation = await validateToken(token);
  if (!validation.ok) {
    logger.error("Token validation failed!");

    throw new Error("Token validation failed!");
  }

  const onBehalfOfToken = await requestOboToken(token, audience);
  if (!onBehalfOfToken.ok) {
    logger.error("onBehalfOfToken not found");
    throw new Error("onBehalfOfToken not found");
  }

  return onBehalfOfToken.token;
}
