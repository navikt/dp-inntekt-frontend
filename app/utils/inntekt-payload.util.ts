interface PayloadMedInntekter {
  virksomheter?: { virksomhetsnummer?: string; inntekter?: { beskrivelse?: unknown }[] }[];
}

// Backend avviser tom beskrivelse med 400, så vi fanger det her før kallet og unngår å logge personopplysninger.
export function finnInntekterUtenBeskrivelse(payload: string | undefined): number {
  if (!payload) return 0;

  let parsed: PayloadMedInntekter;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return 0;
  }

  return (parsed.virksomheter ?? [])
    .flatMap((virksomhet) => virksomhet.inntekter ?? [])
    .filter((inntekt) => typeof inntekt.beskrivelse !== "string" || inntekt.beskrivelse === "")
    .length;
}
