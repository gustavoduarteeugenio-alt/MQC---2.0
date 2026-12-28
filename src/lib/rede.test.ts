import { describe, expect, it } from "vitest";
import { ehFalhaDeRede } from "./rede";

describe("ehFalhaDeRede", () => {
  it("reconhece o fetch que não completou", () => {
    // O que o navegador devolve com o projeto pausado: o nome não resolve.
    expect(ehFalhaDeRede({ message: "Failed to fetch" })).toBe(true);
    expect(ehFalhaDeRede({ message: "Load failed" })).toBe(true);
    expect(ehFalhaDeRede({ message: "NetworkError when attempting to fetch resource." })).toBe(true);
    expect(ehFalhaDeRede({ name: "AuthRetryableFetchError", status: 0 })).toBe(true);
  });

  it("trata servidor caído ou religando como falha de rede", () => {
    expect(ehFalhaDeRede({ status: 503, message: "Service Unavailable" })).toBe(true);
    expect(ehFalhaDeRede({ status: 504 })).toBe(true);
    expect(ehFalhaDeRede({ status: 500 })).toBe(true);
  });

  it("não confunde credencial errada com queda", () => {
    // O caso que motivou tudo: isto PRECISA continuar dizendo "senha incorreta".
    expect(ehFalhaDeRede({ status: 400, code: "invalid_credentials", message: "Invalid login credentials" })).toBe(
      false,
    );
    expect(ehFalhaDeRede({ status: 400, code: "email_not_confirmed", message: "Email not confirmed" })).toBe(false);
    expect(ehFalhaDeRede({ status: 429, message: "Email rate limit exceeded" })).toBe(false);
    expect(ehFalhaDeRede({ status: 422, message: "User already registered" })).toBe(false);
  });

  it("na dúvida, não assume queda", () => {
    expect(ehFalhaDeRede(null)).toBe(false);
    expect(ehFalhaDeRede(undefined)).toBe(false);
    expect(ehFalhaDeRede({})).toBe(false);
    expect(ehFalhaDeRede({ message: "" })).toBe(false);
  });
});
