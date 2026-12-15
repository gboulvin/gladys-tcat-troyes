# TCAT Troyes

Siga la red de autobuses TCAT de Troyes (Troyes Champagne Métropole) desde Gladys: alertas de servicio, vehículos en circulación y la próxima salida en una parada. La integración lee los datos abiertos en tiempo real de la red (GTFS-Realtime, publicados en transport.data.gouv.fr): sin cuenta ni clave de API. Funciona a través de la nube y solo para la red de Troyes (Francia).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **TCAT Troyes** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

- **Identificador de parada** (opcional): el `stop_id` GTFS de la parada cuya próxima salida desea ver. Se encuentra en el archivo `stops.txt` de los datos GTFS de TCAT. Déjelo vacío para omitir la próxima salida.
- **Intervalo de actualización**: frecuencia de lectura de los feeds (mínimo 60 s, 300 s por defecto).

El botón **Probar los feeds TCAT** comprueba que los datos se pueden leer.

## Uso

Cree el dispositivo **TCAT Troyes** desde la pestaña de descubrimiento. Aporta dos valores: **Alertas activas** (número de alertas de servicio en curso) y **Próxima salida** (minutos, solo con un identificador de parada). Puede mostrarlos en gráficos y usarlos en escenas.

## Escenas y paneles

- **Disparador «Nueva alerta TCAT»**: se activa una vez por cada alerta nueva, nunca por las que ya estaban en curso al iniciar la integración. Filtro por efecto (desvío, sin servicio...). Variables: efecto, líneas, título, descripción.
- **Acción «Actualizar la red TCAT»**: lee los feeds ahora y devuelve el número de alertas, el número de vehículos y los minutos hasta la próxima salida (-1 si no hay).
- **Widget «Red TCAT»**: alertas, próxima salida, vehículos en servicio, la última alerta y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-tcat-troyes/issues). Datos: TCAT / Troyes Champagne Métropole, licencia ODbL.
