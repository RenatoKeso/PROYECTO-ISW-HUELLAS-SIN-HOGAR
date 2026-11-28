import { ejecutarEnTransaccion } from "../config/prisma.js";
import {
  buscarVoluntarioPorEmail,
  buscarPostulacionVigente,
  crearPostulacionVoluntario,
  listarPostulacionesVoluntario,
  buscarPostulacionVoluntarioPorId,
  crearVoluntario,
  marcarPostulacionRevisada,
  buscarActividadVoluntario,
  volverARevision,
  eliminarVoluntario,
  buscarCurriculum,
} from "../repositories/postulacionVoluntarioRepository.js";
import {
  yaEsVoluntario,
  postulacionEnRevision,
  postulacionVoluntarioNoEncontrada,
  postulacionYaRevisada,
  postulacionSinRevisar,
  voluntarioConActividad,
  curriculumNoEsPdf,
  curriculumNoEncontrado,
  correoNoExiste,
  codigoInvalido,
  codigoMuyPronto,
} from "../entities/postulacionVoluntarioErrors.js";

import { dominioRecibeCorreos } from "./correoExiste.js";
import { crearCodigo, codigoEsValido, borrarCodigo } from "./codigoCorreoService.js";
import { enviarCodigoVerificacion } from "./correoService.js";

const DEPENDENCIAS_POR_DEFECTO = {
  buscarVoluntarioPorEmail,
  buscarPostulacionVigente,
  crearPostulacionVoluntario,
  buscarPostulacionVoluntarioPorId,
  crearVoluntario,
  marcarPostulacionRevisada,
  buscarActividadVoluntario,
  volverARevision,
  eliminarVoluntario,
  ejecutarEnTransaccion,
  dominioRecibeCorreos,
  codigoEsValido,
  borrarCodigo,
};

export async function enviarCodigoPostulacion(email) {
  if (!(await dominioRecibeCorreos(email))) throw correoNoExiste();

  const codigo = crearCodigo(email);
  if (!codigo) throw codigoMuyPronto();

  await enviarCodigoVerificacion(email, codigo);
}

export async function postularComoVoluntario(datos, dependencias = DEPENDENCIAS_POR_DEFECTO) {
 const {
    buscarVoluntarioPorEmail,
    buscarPostulacionVigente,
    crearPostulacionVoluntario,
    dominioRecibeCorreos,
    codigoEsValido,
    borrarCodigo,
  } = dependencias;

  if (!(await dominioRecibeCorreos(datos.email))) throw correoNoExiste();
  if (!codigoEsValido(datos.email, datos.codigo)) throw codigoInvalido();

  const voluntario = await buscarVoluntarioPorEmail(datos.email);

  if (voluntario) throw yaEsVoluntario();

  const vigente = await buscarPostulacionVigente(datos.email);

  if (vigente && vigente.estado === "ACEPTADA") throw yaEsVoluntario();
  if (vigente) throw postulacionEnRevision();

  const otraHabilidad = datos.habilidades.includes("OTRA") ? datos.otraHabilidad : null;

  const { curriculumBase64, codigo, ...resto } = datos;
  let curriculum = null;

  if (curriculumBase64) {
    curriculum = Buffer.from(curriculumBase64, "base64");
    if (curriculum.subarray(0, 4).toString() !== "%PDF") throw curriculumNoEsPdf();
  }
  const postulacion = await crearPostulacionVoluntario({ ...resto, otraHabilidad, curriculum });
  borrarCodigo(datos.email);
 
  return postulacion;
}

export async function obtenerPostulacionesVoluntario(estado) {
  return listarPostulacionesVoluntario(estado);
}

export async function revisarPostulacionVoluntario(
  { postulacionId, decision, motivoRechazo, revisadaPorId },
  dependencias = DEPENDENCIAS_POR_DEFECTO,
) {
  const {
    buscarPostulacionVoluntarioPorId,
    buscarVoluntarioPorEmail,
    crearVoluntario,
    marcarPostulacionRevisada,
    ejecutarEnTransaccion,
  } = dependencias;

  const postulacion = await buscarPostulacionVoluntarioPorId(postulacionId);

  if (!postulacion) throw postulacionVoluntarioNoEncontrada(postulacionId);
  if (postulacion.estado !== "EN_REVISION") throw postulacionYaRevisada();

  const revision = { fechaRevision: new Date(), revisadaPorId };

  if (decision === "RECHAZADA") {
    const cambiadas = await marcarPostulacionRevisada(postulacionId, {
      ...revision,
      estado: "RECHAZADA",
      motivoRechazo,
    });

    if (cambiadas === 0) throw postulacionYaRevisada();

    return buscarPostulacionVoluntarioPorId(postulacionId);
  }

  const existente = await buscarVoluntarioPorEmail(postulacion.email);

  if (existente) throw yaEsVoluntario();

  await ejecutarEnTransaccion(async (cliente) => {
    const voluntario = await crearVoluntario(
      { nombre: postulacion.nombre, email: postulacion.email, telefono: postulacion.telefono },
      cliente,
    );

    const cambiadas = await marcarPostulacionRevisada(
      postulacionId,
      { ...revision, estado: "ACEPTADA", voluntarioId: voluntario.id },
      cliente,
    );

    if (cambiadas === 0) throw postulacionYaRevisada();
  });

  return buscarPostulacionVoluntarioPorId(postulacionId);
}

export async function deshacerRevisionPostulacionVoluntario(
  postulacionId,
  dependencias = DEPENDENCIAS_POR_DEFECTO,
) {
  const {
    buscarPostulacionVoluntarioPorId,
    buscarActividadVoluntario,
    volverARevision,
    eliminarVoluntario,
    ejecutarEnTransaccion,
  } = dependencias;

  const postulacion = await buscarPostulacionVoluntarioPorId(postulacionId);

  if (!postulacion) throw postulacionVoluntarioNoEncontrada(postulacionId);
  if (postulacion.estado === "EN_REVISION") throw postulacionSinRevisar();

  const voluntario = postulacion.voluntarioId
    ? await buscarActividadVoluntario(postulacion.voluntarioId)
    : null;

  if (voluntario) {
    const actividad = Object.values(voluntario._count).some((cantidad) => cantidad > 0);

    if (voluntario.usuario || actividad) throw voluntarioConActividad();
  }


  await ejecutarEnTransaccion(async (cliente) => {
    const cambiadas = await volverARevision(postulacionId, postulacion.estado, cliente);

    if (cambiadas === 0) throw postulacionYaRevisada();

    if (voluntario) await eliminarVoluntario(voluntario.id, cliente);
  });

  return buscarPostulacionVoluntarioPorId(postulacionId);
}

export async function obtenerCurriculum(id) {
  const postulacion = await buscarCurriculum(id);

  if (!postulacion) throw postulacionVoluntarioNoEncontrada(id);
  if (!postulacion.curriculum) throw curriculumNoEncontrado();

  return postulacion;
}
