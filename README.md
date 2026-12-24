# Shami

Guía de estudio en español para los ocho capítulos de *Syrian Colloquial Arabic: A Functional Course*, de Mary-Jane Liddicoat, Richard Lennane e Iman Abdul Rahim (3.ª edición, 2008). Es un proyecto independiente. El libro y sus grabaciones no se distribuyen aquí.

- **Vocabulario** permite buscar en árabe, español, transcripción, ejemplos y temas. Pulsa una fila para consultar el ejemplo y la sección, o el marcador para guardarla en este navegador.
- **Gramática** reúne explicaciones breves con ejemplos y referencias a las páginas impresas.
- **Práctica** crea sesiones aleatorias en ambas direcciones con las palabras de un capítulo, sección, tema o selección guardada. También puedes iniciar una sesión directamente con los resultados de una búsqueda.

## Desarrollo

El sitio es estático y usa rutas relativas para funcionar en GitHub Pages. No requiere compilación. Para probarlo en local, ejecuta `python3 -m http.server 8000` en la raíz y abre [localhost](http://localhost:8000). Para comprobar la integridad de los datos y la búsqueda, usa `node --test` con Node 22.12 o posterior.

## Datos y correcciones

Los archivos de [data](data/) usan UTF-8. Cada referencia corresponde a la numeración impresa del libro. Las secciones se calculan a partir de la página de cada entrada.

- `chapters.json` contiene las páginas iniciales de cada diálogo y de las secciones A, B y siguientes en orden.
- `vocabulary.json` guarda una entrada por línea. Conserva el identificador de cada palabra al corregirla o moverla. Las palabras guardadas en el navegador dependen de él. El primer tema aparece en la tabla y todos se pueden buscar.
- `grammar.json` contiene los apuntes. Tanto los apuntes como el vocabulario usan ejemplos en el orden árabe, transcripción y español.

El vocabulario parte de una lista de estudio revisada. Las transcripciones siguen una convención común en minúsculas con 3 para ع, apóstrofo recto para la oclusión glotal y macrones para vocales largas. Se mantienen formas sirias. Para comunicar un error, [abre una incidencia](https://github.com/solanav/shami/issues) con la página, la expresión y la corrección sugerida.

Las fuentes DM Sans, Fraunces y Noto Naskh Arabic se alojan localmente con sus respectivas licencias OFL en [fonts](fonts/).
