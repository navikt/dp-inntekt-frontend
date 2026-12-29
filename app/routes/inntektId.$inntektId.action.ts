import { logger } from "@navikt/pino-logger";
import { redirect } from "react-router";
import type { Route } from "./+types/_index";
import { lagreInntekt } from "~/models/inntekt.server";
import { finnInntekterUtenBeskrivelse } from "~/utils/inntekt-payload.util";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const entries = Object.fromEntries(formData.entries());
  const inntektId = entries["inntektId"] as string;
  const behandlingId = entries["behandlingId"] as string;
  const opplysningTypeId = entries["opplysningId"] as string;
  const erArena = (entries["erArena"] as string) || "false";
  const payload = entries["payload"] as string;

  const antallUtenBeskrivelse = finnInntekterUtenBeskrivelse(payload);
  if (antallUtenBeskrivelse > 0) {
    logger.warn(
      { inntektId, behandlingId, antallUtenBeskrivelse },
      "Avviser lagring: inntekt(er) mangler inntektstype",
    );
    throw new Response("Inntektstype er påkrevd for alle inntekter", {
      status: 400,
      statusText: "Bad Request",
    });
  }

  const lagreInntektResponse = await lagreInntekt(
    request,
    inntektId,
    behandlingId,
    opplysningTypeId,
    erArena,
    payload,
  );

  if (!lagreInntektResponse.ok) {
    throw new Response("Feil ved lagring av inntekt", {
      status: lagreInntektResponse.status,
      statusText: lagreInntektResponse.statusText,
    });
  }

  const nyInntektId = await lagreInntektResponse.text();

  const queryParams = [
    behandlingId && behandlingId !== "undefined" && `behandlingId=${behandlingId}`,
    opplysningTypeId && opplysningTypeId !== "undefined" && `opplysningId=${opplysningTypeId}`,
    erArena && erArena !== "undefined" && `erArena=${erArena}`,
    "inntektLagret=true",
  ]
    .filter(Boolean)
    .join("&");

  const redirectUrl = `/inntektId/${nyInntektId}${queryParams ? `?${queryParams}` : ""}`;

  return redirect(redirectUrl);
}
