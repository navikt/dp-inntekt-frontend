// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRoutesStub } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InntektProvider, useInntekt } from "~/context/inntekt-context";
import type { IUklassifisertInntekt } from "~/types/inntekt.types";
import InntektsKildeModal from "./InntektsKildeModal";

const uklassifisertInntekt: IUklassifisertInntekt = {
  virksomheter: [],
  mottaker: { pnr: "", navn: "" },
  periode: { fraOgMed: "2023-11", tilOgMed: "2026-10" },
  timestamp: null,
};

function VirksomheterProbe() {
  const { uklassifisertInntekt } = useInntekt();
  return <pre data-testid="virksomheter">{JSON.stringify(uklassifisertInntekt.virksomheter)}</pre>;
}

function renderModal() {
  const Stub = createRoutesStub([
    {
      id: "routes/inntektId.$inntektId",
      path: "/",
      loader: () => uklassifisertInntekt,
      Component: () => (
        <InntektProvider uklassifisertInntekt={uklassifisertInntekt}>
          <InntektsKildeModal erNyVirksomhet={true} virksomhetsnummer={undefined} />
          <VirksomheterProbe />
        </InntektProvider>
      ),
    },
  ]);
  render(<Stub />);
}

function virksomheter(): { inntekter: { beskrivelse: string }[] }[] {
  return JSON.parse(screen.getByTestId("virksomheter").textContent ?? "[]");
}

async function fyllUtNyInntektskilde(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Legg til inntektskilde" }));
  await user.click(await screen.findByRole("radio", { name: "Norsk virksomhet" }));
  await user.type(screen.getByRole("textbox", { name: "Organisasjonsnummer" }), "889640782");
  await screen.findByText("Test AS");

  const maanedFelt = document.querySelector<HTMLInputElement>(
    'input[name^="20"]:not([readonly])',
  )!;
  await user.type(maanedFelt, "1000");
}

describe("InntektsKildeModal", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ navn: "Test AS" }) })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("legger ikke til inntektskilde uten valgt inntektstype", async () => {
    const user = userEvent.setup();
    renderModal();

    await fyllUtNyInntektskilde(user);
    await user.click(screen.getByRole("button", { name: "Sett inn" }));

    expect(await screen.findByText("Inntektstype er påkrevd")).toBeTruthy();
    expect(virksomheter()).toEqual([]);
  });

  it("legger til inntektskilde med valgt inntektstype", async () => {
    const user = userEvent.setup();
    renderModal();

    await fyllUtNyInntektskilde(user);
    await user.selectOptions(screen.getByRole("combobox", { name: "Inntektstype" }), "fastloenn");
    await user.click(screen.getByRole("button", { name: "Sett inn" }));

    await waitFor(() => expect(virksomheter()).toHaveLength(1));
    expect(virksomheter()[0].inntekter.map((i) => i.beskrivelse)).toEqual(["fastloenn"]);
  });
});
