import { Router } from "express";
import { capturarErrores } from "../middlewares/capturarErrores.js";
import { validarEsquema } from "../middlewares/validarEsquema.js";
import { crearAutenticacion } from "../middlewares/autenticarUsuario.js";
import { autorizarAccion } from "../middlewares/autorizarAccion.js";
import { puedeRevisarPostulacionesVoluntario } from "../services/permisosUsuario.js";
import { postulacionIdParamSchema } from "../validations/adopcionValidation.js";
import {
  postulacionVoluntarioSchema,
  listarPostulacionesVoluntarioQuerySchema,
  revisarPostulacionVoluntarioSchema,
  pedirCodigoSchema,
} from "../validations/postulacionVoluntarioValidation.js";
import { postular, listar, revisar, deshacer, verCurriculum, pedirCodigo } from "../controllers/postulacionVoluntarioController.js";

function limitarCodigos() {
  const pedidos = new Map();

  return (req, res, next) => {
    const ahora = Date.now();
    const dato = pedidos.get(req.ip);

    if (!dato || dato.hasta <= ahora) {
      pedidos.set(req.ip, { cantidad: 1, hasta: ahora + 15 * 60 * 1000 });
      return next();
    }

    if (dato.cantidad >= 10) {
      return res.status(429).json({
        message: "Pediste demasiados códigos. Intenta más tarde",
        code: "LIMITE_CODIGOS",
      });
    }

    dato.cantidad += 1;
    next();
  };
}

export function crearPostulacionVoluntarioRouter({ autenticar = crearAutenticacion() } = {}) {
  const router = Router();

  const soloEquipoVoluntariado = [autenticar, autorizarAccion(puedeRevisarPostulacionesVoluntario)];
    
  router.post("/codigo", limitarCodigos(), validarEsquema(pedirCodigoSchema), capturarErrores(pedirCodigo));


  router.post("/", validarEsquema(postulacionVoluntarioSchema), capturarErrores(postular));

  router.get(
    "/",
    ...soloEquipoVoluntariado,
    validarEsquema(listarPostulacionesVoluntarioQuerySchema, "query"),
    capturarErrores(listar),
  );

  router.get(
    "/:id/curriculum",
    ...soloEquipoVoluntariado,
    validarEsquema(postulacionIdParamSchema, "params"),
    capturarErrores(verCurriculum),
  );

  router.patch(
    "/:id/revision",
    ...soloEquipoVoluntariado,
    validarEsquema(postulacionIdParamSchema, "params"),
    validarEsquema(revisarPostulacionVoluntarioSchema),
    capturarErrores(revisar),
  );

  router.patch(
    "/:id/deshacer",
    ...soloEquipoVoluntariado,
    validarEsquema(postulacionIdParamSchema, "params"),
    capturarErrores(deshacer),
  );

  return router;
}