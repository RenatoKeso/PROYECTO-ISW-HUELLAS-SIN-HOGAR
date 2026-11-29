import { randomInt } from "node:crypto";

const codigos = new Map();

const DIEZ_MINUTOS = 10 * 60 * 1000;
const UN_MINUTO = 60 * 1000;

function borrarVencidos() {
  const ahora = Date.now();
  for (const [email, guardado] of codigos) {
    if (ahora > guardado.expira) codigos.delete(email);
  }
}

export function crearCodigo(email) {
  borrarVencidos();

  const anterior = codigos.get(email);
  if (anterior && Date.now() - anterior.creado < UN_MINUTO) return null;

  const codigo = String(randomInt(0, 1000000)).padStart(6, "0");
  codigos.set(email, { codigo, creado: Date.now(), expira: Date.now() + DIEZ_MINUTOS });
  return codigo;
}

export function codigoEsValido(email, codigo) {
  const guardado = codigos.get(email);

  if (!guardado) return false;
  if (Date.now() > guardado.expira) {
    codigos.delete(email);
    return false;
  }

  return guardado.codigo === codigo;
}

export function borrarCodigo(email) {
  codigos.delete(email);
}