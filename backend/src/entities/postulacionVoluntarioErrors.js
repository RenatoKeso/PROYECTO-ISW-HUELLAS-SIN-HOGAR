import { AdopcionError } from "./adopcionErrors.js";

export class PostulacionVoluntarioError extends AdopcionError {
  constructor(codigo, mensaje, estadoHttp) {
    super(codigo, mensaje);
    this.name = "PostulacionVoluntarioError";
    this.estadoHttp = estadoHttp;
  }
}

export function yaEsVoluntario() {
  return new PostulacionVoluntarioError(
    "YA_ES_VOLUNTARIO",
    "Ya eres voluntario del refugio, no necesitas postular",
    409,
  );
}

export function postulacionEnRevision() {
  return new PostulacionVoluntarioError(
    "POSTULACION_EN_REVISION",
    "Ya tienes una postulación en revisión con ese correo",
    409,
  );
}

export function postulacionVoluntarioNoEncontrada(id) {
  return new PostulacionVoluntarioError(
    "POSTULACION_INEXISTENTE",
    `No existe la postulación con id ${id}`,
    404,
  );
}

export function postulacionYaRevisada() {
  return new PostulacionVoluntarioError(
    "POSTULACION_YA_REVISADA",
    "Esta postulación ya fue revisada",
    409,
  );
}
export function postulacionSinRevisar() {
  return new PostulacionVoluntarioError(
    "POSTULACION_SIN_REVISAR",
    "Esta postulación todavía no se revisa, no hay nada que deshacer",
    409,
  );
}

export function voluntarioConActividad() {
  return new PostulacionVoluntarioError(
    "VOLUNTARIO_CON_ACTIVIDAD",
    "No se puede deshacer: el voluntario ya tiene cuenta o actividad en el refugio",
    409,
  );
}

export function curriculumNoEsPdf() {
  return new PostulacionVoluntarioError(
    "CURRICULUM_INVALIDO",
    "El currículum debe ser un archivo PDF",
    400,
  );
}

export function curriculumNoEncontrado() {
  return new PostulacionVoluntarioError(
    "CURRICULUM_INEXISTENTE",
    "Esta postulación no tiene currículum",
    404,
  );
}

export function correoNoExiste() {
  return new PostulacionVoluntarioError(
    "CORREO_NO_EXISTE",
    "El correo no existe. Revisa que esté bien escrito (por ejemplo: gmail.com)",
    400,
  );
}

export function codigoInvalido() {
  return new PostulacionVoluntarioError(
    "CODIGO_INVALIDO",
    "El código no es correcto o ya expiró. Pide uno nuevo",
    400,
  );
}

export function codigoMuyPronto() {
  return new PostulacionVoluntarioError(
    "CODIGO_MUY_PRONTO",
    "Ya te enviamos un código. Espera un minuto antes de pedir otro",
    429,
  );
}