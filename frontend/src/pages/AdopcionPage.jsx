import { Dog, Cat, PawPrint, Venus, Mars, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarAnimalesEnAdopcion } from "../services/adopcionesService.js";
import {
  FILTROS,
  FILTROS_VACIOS,
  filtrarAnimales,
  textoEtapa,
} from "../utils/filtrosAdopcion.js";
import { ESPECIES, formatearEdad } from "../utils/formatoAdopcion.js";
import { urlImagen } from "../utils/urlImagen.js";
import "../styles/adopcion.css";

// Mientras no haya fotos en la base de datos, se muestra un dibujo segun la especie.
const DIBUJOS = {
  PERRO: <Dog size={48} />,
  GATO: <Cat size={48} />,
  OTRO: <PawPrint size={48} />,
};

function SimboloSexo({ sexo }) {
  if (sexo === "HEMBRA") {
    return (
      <span className="sexo sexo-hembra" role="img" aria-label="Hembra" title="Hembra">
        <Venus size={16} />
      </span>
    );
  }

  if (sexo === "MACHO") {
    return (
      <span className="sexo sexo-macho" role="img" aria-label="Macho" title="Macho">
        <Mars size={16} />
      </span>
    );
  }

  return null;
}

function TarjetaAnimal({ animal }) {
  const primeraLinea = [textoEtapa(animal.edad), formatearEdad(animal.edad)];
  const segundaLinea = [ESPECIES[animal.especie], animal.raza];
  const imagen = urlImagen(animal.imagenUrl);

  return (
    <article className="tarjeta tarjeta-animal">
      <div className={`foto-animal foto-${animal.especie.toLowerCase()}`}>
        {imagen ? (
          <img
            src={imagen}
            alt={animal.nombre ? `Foto de ${animal.nombre}` : "Foto del animal"}
            loading="lazy"
          />
        ) : (
          <span aria-hidden="true">{DIBUJOS[animal.especie]}</span>
        )}
      </div>

      <h3>
        {animal.nombre || "Sin nombre"}
        <SimboloSexo sexo={animal.sexoAnimal} />
      </h3>
      <p>{primeraLinea.filter(Boolean).join(" · ")}</p>
      <p>{segundaLinea.filter(Boolean).join(" · ")}</p>
      {/* El animal elegido viaja en el estado de la navegacion y no en la URL:
          la direccion queda /adopcion/postular, sin ids ni codigos. */}
      <Link to="/adopcion/postular" state={{ animalId: animal.id }} className="boton boton-postular">
        Postular
      </Link>
    </article>
  );
}

function PanelFiltros({ filtros, hayFiltros, onCambiar, onLimpiar }) {
  return (
    <aside className="filtros" aria-label="Filtros">
      {FILTROS.map((filtro) => (
        <fieldset key={filtro.grupo}>
          <legend>{filtro.titulo}</legend>

          {filtro.opciones.map((opcion) => (
            <label key={opcion.valor}>
              <input
                type="checkbox"
                checked={filtros[filtro.grupo].includes(opcion.valor)}
                onChange={() => onCambiar(filtro.grupo, opcion.valor)}
              />
              {opcion.texto}
            </label>
          ))}
        </fieldset>
      ))}

      {hayFiltros && (
        <button
          type="button"
          className="boton boton-secundario"
          onClick={onLimpiar}
        >
          Limpiar filtros
        </button>
      )}
    </aside>
  );
}

function AdopcionPage() {
  const [animales, setAnimales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);

  useEffect(() => {
    listarAnimalesEnAdopcion()
      .then((respuesta) => setAnimales(respuesta.animales))
      .catch((errorCarga) => setError(errorCarga.message))
      .finally(() => setCargando(false));
  }, []);

  // Marca o desmarca una opcion dentro de un grupo (especie, sexo o edad).
  function alternarFiltro(grupo, valor) {
    setFiltros((actuales) => {
      const marcados = actuales[grupo];
      const nuevos = marcados.includes(valor)
        ? marcados.filter((marcado) => marcado !== valor)
        : [...marcados, valor];

      return { ...actuales, [grupo]: nuevos };
    });
  }

  const visibles = filtrarAnimales(animales, filtros);
  const hayFiltros = Object.values(filtros).some((marcados) => marcados.length > 0);
  const listo = !cargando && !error;

  return (
    <section className="bloque">
      <Link to="/" className="volver-link"><ArrowLeft size={16} /> Volver al inicio</Link>
      <h2>Animales en adopción</h2>
      <p>
        Estos son los animales del refugio que esperan un hogar. Elige uno y
        envía tu postulación.
      </p>

      <div className="adopcion-layout">
        <PanelFiltros
          filtros={filtros}
          hayFiltros={hayFiltros}
          onCambiar={alternarFiltro}
          onLimpiar={() => setFiltros(FILTROS_VACIOS)}
        />

        <div>
          {cargando && <p>Cargando animales...</p>}

          {error && (
            <p className="mensaje mensaje-error">
              No se pudieron cargar los animales: {error}
            </p>
          )}

          {listo && animales.length === 0 && (
            <p>Por ahora no hay animales en adopción.</p>
          )}

          {listo && animales.length > 0 && (
            <p className="resultado">
              {visibles.length === 1
                ? "1 animal encontrado"
                : `${visibles.length} animales encontrados`}
            </p>
          )}

          {listo && animales.length > 0 && visibles.length === 0 && (
            <p>Ningún animal coincide con los filtros elegidos.</p>
          )}

          <div className="catalogo">
            {visibles.map((animal) => (
              <TarjetaAnimal key={animal.id} animal={animal} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AdopcionPage;