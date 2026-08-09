CREATE TABLE IF NOT EXISTS directorio (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  empresa varchar(200) NOT NULL,
  proveedor varchar(13) NOT NULL
    CHECK (proveedor IN ('Nacional', 'Internacional')),
  direccion_fisica varchar(500),
  web varchar(500),
  correo_electronico varchar(254),
  numero varchar(9)
    CHECK (numero IS NULL OR numero ~ '^[0-9]{9}$'),
  otros varchar(2000),
  created_by varchar(100) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS directorio_empresa_idx
  ON directorio (empresa);

CREATE INDEX IF NOT EXISTS directorio_created_at_idx
  ON directorio (created_at DESC);
