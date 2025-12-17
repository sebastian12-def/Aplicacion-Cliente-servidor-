// Sistema de gestión de datos JSON - Arquitectura basada en clases
class GestorDatos {
    constructor() {
        this.datosCliente = {};
        this.datosServidor = {};
        this.listaUsuarios = [];
        this.usuarioActivo = null;
        this.inicializar();
    }

    obtenerElemento(identificador) {
        return document.getElementById(identificador);
    }

    agregarMensaje(contenedorId, mensaje) {
        const contenedor = this.obtenerElemento(contenedorId);
        if (!contenedor) return;
        const linea = document.createElement('div');
        linea.textContent = mensaje;
        linea.className = 'linea-mensaje';
        contenedor.appendChild(linea);
        contenedor.scrollTop = contenedor.scrollHeight;
    }

    mostrarEvento(contenedorId, descripcion) {
        const contenedor = this.obtenerElemento(contenedorId);
        if (!contenedor) return;
        const burbuja = document.createElement('div');
        const esCliente = contenedorId === 'eventosCliente';
        burbuja.className = 'burbuja-evento ' + (esCliente ? 'tipo-cliente' : 'tipo-servidor');
        burbuja.textContent = descripcion;
        contenedor.appendChild(burbuja);
        contenedor.scrollTop = contenedor.scrollHeight;
    }

    renderizarJSON(elementoId, objeto) {
        const elemento = this.obtenerElemento(elementoId);
        if (!elemento) return;
        elemento.textContent = JSON.stringify(objeto, null, 2);
    }

    convertirARuta(entrada) {
        if (!entrada) return [];
        if (Array.isArray(entrada)) return entrada;
        return String(entrada).split('.');
    }

    leerValorEnRuta(objeto, ruta) {
        const segmentos = this.convertirARuta(ruta);
        let actual = objeto;
        for (const segmento of segmentos) {
            if (actual === null || actual === undefined || typeof actual !== 'object') {
                return undefined;
            }
            actual = actual[segmento];
        }
        return actual;
    }

    escribirValorEnRuta(objeto, ruta, nuevoValor) {
        const segmentos = this.convertirARuta(ruta);
        if (segmentos.length === 0) return;
        
        let actual = objeto;
        for (let i = 0; i < segmentos.length - 1; i++) {
            const clave = segmentos[i];
            if (typeof actual[clave] !== 'object' || actual[clave] === null) {
                actual[clave] = {};
            }
            actual = actual[clave];
        }
        actual[segmentos[segmentos.length - 1]] = nuevoValor;
    }

    cambiarNombreClave(objeto, ruta, nuevoNombre) {
        const segmentos = this.convertirARuta(ruta);
        if (segmentos.length === 0) return objeto;
        
        const claveAntigua = segmentos.pop();
        const padre = segmentos.length > 0 ? this.leerValorEnRuta(objeto, segmentos) : objeto;
        
        if (!padre || typeof padre !== 'object') return objeto;
        
        const objetoReconstruido = {};
        for (const [clave, valor] of Object.entries(padre)) {
            if (clave === claveAntigua) {
                objetoReconstruido[nuevoNombre] = valor;
            } else {
                objetoReconstruido[clave] = valor;
            }
        }
        
        if (segmentos.length === 0) return objetoReconstruido;
        
        const copia = JSON.parse(JSON.stringify(objeto));
        let navegador = copia;
        for (let i = 0; i < segmentos.length - 1; i++) {
            navegador = navegador[segmentos[i]];
        }
        navegador[segmentos[segmentos.length - 1]] = objetoReconstruido;
        return copia;
    }

    actualizarNombreEnCache(ruta, nuevoNombre) {
        this.listaUsuarios = this.listaUsuarios.map(
            usuario => this.cambiarNombreClave(usuario, ruta, nuevoNombre)
        );
    }

    poblarSelectorPropiedades(objeto) {
        const selector = this.obtenerElemento('selectorPropiedad');
        const contenedorSub = this.obtenerElemento('contenedorSubpropiedades');
        
        if (!selector) return;
        
        selector.innerHTML = '';
        if (contenedorSub) contenedorSub.innerHTML = '';
        
        const propiedades = Object.keys(objeto || {});
        propiedades.forEach(prop => {
            const opcion = document.createElement('option');
            opcion.value = prop;
            opcion.textContent = prop;
            selector.appendChild(opcion);
        });
        
        if (selector.options.length > 0) {
            selector.selectedIndex = 0;
            const primeraProp = selector.value;
            const valorProp = objeto ? objeto[primeraProp] : undefined;
            
            if (valorProp && typeof valorProp === 'object' && !Array.isArray(valorProp)) {
                this.construirSelectoresAnidados([primeraProp], objeto);
            }
        }
    }

    construirSelectoresAnidados(rutaBase, objetoBase) {
        const contenedor = this.obtenerElemento('contenedorSubpropiedades');
        if (!contenedor) return;
        
        contenedor.innerHTML = '';
        
        const raiz = rutaBase && rutaBase[0];
        if (!raiz) return;
        
        let rutaActual = [raiz];
        let valorActual = this.leerValorEnRuta(objetoBase, rutaActual);
        
        while (valorActual && typeof valorActual === 'object' && !Array.isArray(valorActual)) {
            const selectorNuevo = document.createElement('select');
            selectorNuevo.className = 'select subpropiedad';
            
            for (const clave of Object.keys(valorActual)) {
                const opcion = document.createElement('option');
                opcion.value = clave;
                opcion.textContent = clave;
                selectorNuevo.appendChild(opcion);
            }
            
            const nivelActual = contenedor.querySelectorAll('select').length;
            const claveDeseada = rutaBase[nivelActual + 1];
            
            if (claveDeseada) {
                const opciones = Array.from(selectorNuevo.options);
                if (opciones.some(op => op.value === claveDeseada)) {
                    selectorNuevo.value = claveDeseada;
                }
            }
            
            selectorNuevo.addEventListener('change', (evento) => {
                const todosSelectores = Array.from(contenedor.querySelectorAll('select'));
                const indice = todosSelectores.indexOf(evento.target);
                
                const claves = [this.obtenerElemento('selectorPropiedad')?.value || ''];
                for (let i = 0; i <= indice; i++) {
                    claves.push(todosSelectores[i].value);
                }
                
                const flujo = this.obtenerElemento('flujoSeleccionado')?.value || 'cliente-servidor';
                const base = flujo === 'cliente-servidor' ? this.datosCliente : this.datosServidor;
                this.construirSelectoresAnidados(claves, base);
            });
            
            contenedor.appendChild(selectorNuevo);
            rutaActual.push(selectorNuevo.value);
            valorActual = this.leerValorEnRuta(objetoBase, rutaActual);
        }
        
        this.actualizarCampoValor();
    }

    actualizarCampoValor() {
        try {
            const rutaCompleta = this.obtenerRutaSeleccionada();
            const flujo = this.obtenerElemento('flujoSeleccionado')?.value || 'cliente-servidor';
            const base = flujo === 'cliente-servidor' ? this.datosCliente : this.datosServidor;
            const valor = this.leerValorEnRuta(base, rutaCompleta);
            
            const campoInput = this.obtenerElemento('inputNuevoValor');
            if (campoInput) {
                campoInput.value = valor === undefined ? '' : (typeof valor === 'string' ? valor : JSON.stringify(valor));
            }
        } catch (error) {}
    }

    obtenerRutaSeleccionada() {
        const selectorPrincipal = this.obtenerElemento('selectorPropiedad');
        const contenedorSub = this.obtenerElemento('contenedorSubpropiedades');
        const ruta = [];
        
        if (!selectorPrincipal) return ruta;
        
        const propPrincipal = selectorPrincipal.value;
        if (!propPrincipal) return ruta;
        
        ruta.push(propPrincipal);
        
        if (!contenedorSub) return ruta;
        
        const selectoresAnidados = Array.from(contenedorSub.querySelectorAll('select'));
        for (const selector of selectoresAnidados) {
            ruta.push(selector.value);
        }
        
        return ruta;
    }

    async cargarDatosExternos() {
        this.limpiarSalida();
        const endpoint = 'https://jsonplaceholder.typicode.com/users';
        
        try {
            const respuesta = await fetch(endpoint);
            if (!respuesta.ok) throw new Error('Error HTTP: ' + respuesta.status);
            
            const datos = await respuesta.json();
            
            this.listaUsuarios = datos.map(d => JSON.parse(JSON.stringify(d)));
            this.datosCliente = datos[0] ? JSON.parse(JSON.stringify(datos[0])) : {};
            this.datosServidor = {};
            
            const selectorUsuario = this.obtenerElemento('selectorUsuario');
            if (selectorUsuario) {
                selectorUsuario.innerHTML = '';
                datos.forEach(item => {
                    const opcion = document.createElement('option');
                    opcion.value = item.id;
                    opcion.textContent = `Usuario #${item.id}`;
                    selectorUsuario.appendChild(opcion);
                });
                
                selectorUsuario.addEventListener('change', () => {
                    const idSeleccionado = parseInt(selectorUsuario.value, 10);
                    const usuarioEncontrado = this.listaUsuarios.find(u => u.id === idSeleccionado);
                    if (usuarioEncontrado) {
                        this.datosCliente = JSON.parse(JSON.stringify(usuarioEncontrado));
                        this.poblarSelectorPropiedades(this.datosCliente);
                        this.renderizarJSON('jsonCliente', this.datosCliente);
                    }
                });
                
                selectorUsuario.disabled = false;
            }
            
            this.poblarSelectorPropiedades(this.datosCliente);
            this.renderizarJSON('jsonCliente', this.datosCliente);
            this.renderizarJSON('jsonServidor', this.datosServidor);
            this.agregarMensaje('mensajesCliente', `Se cargaron ${datos.length} usuarios`);
            this.agregarMensaje('mensajesServidor', 'Sistema preparado');
            
        } catch (error) {
            this.agregarMensaje('mensajesCliente', 'Fallo al cargar: ' + error.message);
        }
    }

    transmitirDatos() {
        try {
            this.datosServidor = JSON.parse(JSON.stringify(this.datosCliente));
            this.renderizarJSON('jsonServidor', this.datosServidor);
            this.mostrarEvento('eventosCliente', 'Cliente serializa con JSON.stringify() y transmite');
            this.mostrarEvento('eventosServidor', 'Servidor deserializa con JSON.parse() y procesa');
        } catch (error) {
            alert('Error en transmisión: ' + error.message);
        }
    }

    modificarDatos() {
        const tipoMod = this.obtenerElemento('tipoModificacion')?.value || 'value';
        const flujo = this.obtenerElemento('flujoSeleccionado')?.value || 'cliente-servidor';
        const valorIngresado = this.obtenerElemento('inputNuevoValor')?.value || '';
        
        try {
            const ruta = this.obtenerRutaSeleccionada();
            
            if (ruta.length === 0) {
                alert('Primero selecciona una propiedad para modificar.');
                return;
            }
            
            const modificandoCliente = flujo === 'cliente-servidor';
            
            if (tipoMod === 'value') {
                let valorProcesado;
                try {
                    valorProcesado = JSON.parse(valorIngresado);
                } catch {
                    valorProcesado = valorIngresado;
                }
                
                if (modificandoCliente) {
                    this.escribirValorEnRuta(this.datosCliente, ruta, valorProcesado);
                } else {
                    this.escribirValorEnRuta(this.datosServidor, ruta, valorProcesado);
                }
            } else {
                const nuevaClave = (valorIngresado || '').trim();
                if (!nuevaClave) {
                    alert('Ingresa el nuevo nombre para la clave.');
                    return;
                }
                
                if (modificandoCliente) {
                    this.datosCliente = this.cambiarNombreClave(this.datosCliente, ruta, nuevaClave);
                    this.actualizarNombreEnCache(ruta, nuevaClave);
                    this.poblarSelectorPropiedades(this.datosCliente);
                } else {
                    this.datosServidor = this.cambiarNombreClave(this.datosServidor, ruta, nuevaClave);
                    this.actualizarNombreEnCache(ruta, nuevaClave);
                    this.poblarSelectorPropiedades(this.datosServidor);
                }
            }
            
            if (modificandoCliente) {
                this.renderizarJSON('jsonCliente', this.datosCliente);
                this.mostrarEvento('eventosCliente', `Modificado ${tipoMod === 'value' ? 'valor' : 'clave'} en Cliente`);
            } else {
                this.renderizarJSON('jsonServidor', this.datosServidor);
                this.mostrarEvento('eventosServidor', `Modificado ${tipoMod === 'value' ? 'valor' : 'clave'} en Servidor`);
                
                this.mostrarEvento('eventosServidor', 'Servidor serializa y envía respuesta');
                this.datosCliente = JSON.parse(JSON.stringify(this.datosServidor));
                this.renderizarJSON('jsonCliente', this.datosCliente);
                this.mostrarEvento('eventosCliente', 'Cliente recibe y deserializa respuesta');
            }
            
            const inputValor = this.obtenerElemento('inputNuevoValor');
            if (inputValor) inputValor.value = '';
            
        } catch (error) {
            alert('Error al modificar: ' + error.message);
        }
    }

    limpiarSalida() {
        const salida = this.obtenerElemento('resultadoOculto');
        if (salida) salida.textContent = '';
    }

    inicializar() {
        document.addEventListener('DOMContentLoaded', () => {
            const selectorProp = this.obtenerElemento('selectorPropiedad');
            if (selectorProp) {
                selectorProp.addEventListener('change', () => {
                    const flujo = this.obtenerElemento('flujoSeleccionado')?.value || 'cliente-servidor';
                    const base = flujo === 'cliente-servidor' ? this.datosCliente : this.datosServidor;
                    this.construirSelectoresAnidados([selectorProp.value], base);
                });
            }
            
            const selectorFlujo = this.obtenerElemento('flujoSeleccionado');
            if (selectorFlujo) {
                selectorFlujo.addEventListener('change', () => {
                    const direccion = selectorFlujo.value;
                    if (direccion === 'cliente-servidor') {
                        this.poblarSelectorPropiedades(this.datosCliente);
                    } else {
                        this.poblarSelectorPropiedades(this.datosServidor);
                    }
                });
            }
            
            const btnTransmitir = this.obtenerElemento('btnTransmitir');
            if (btnTransmitir) {
                btnTransmitir.addEventListener('click', () => this.transmitirDatos());
            }
            
            const btnModificar = this.obtenerElemento('btnModificar');
            if (btnModificar) {
                btnModificar.addEventListener('click', () => this.modificarDatos());
            }
            
            this.cargarDatosExternos();
        });
    }
}

const aplicacion = new GestorDatos();
