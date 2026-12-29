import { describe, expect, it } from "vitest";
import { finnInntekterUtenBeskrivelse } from "./inntekt-payload.util";
import { lagInntektListe } from "./ny-inntekt-kilde.util";

const payloadMed = (beskrivelse: string) =>
  JSON.stringify({
    virksomheter: [
      {
        avvikListe: [],
        inntekter: lagInntektListe(beskrivelse, "ORGANISASJON", "123456789", [
          { dato: "2025-01", belop: "1000" },
        ]),
      },
    ],
  });

describe("finnInntekterUtenBeskrivelse", () => {
  it("teller inntekter med tom beskrivelse", () => {
    expect(finnInntekterUtenBeskrivelse(payloadMed(""))).toBe(1);
  });

  it("teller inntekter uten beskrivelse", () => {
    const payload = JSON.stringify({ virksomheter: [{ inntekter: [{ belop: "1" }] }] });
    expect(finnInntekterUtenBeskrivelse(payload)).toBe(1);
  });

  it("godtar utfylt beskrivelse", () => {
    expect(finnInntekterUtenBeskrivelse(payloadMed("fastloenn"))).toBe(0);
  });

  it("ignorerer ugyldig eller manglende payload", () => {
    expect(finnInntekterUtenBeskrivelse(undefined)).toBe(0);
    expect(finnInntekterUtenBeskrivelse("{ikke json")).toBe(0);
  });
});
