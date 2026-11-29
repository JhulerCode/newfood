<template>
    <div class="vista vista-fill">
        <div class="head">
            <strong>Comprobantes detallado</strong>

            <div class="buttons"></div>
        </div>

        <div class="card">
            <JdTable
                :name="tableName"
                :columns="columns"
                :datos="vista.comprobantes || []"
                :configFiltros="openConfigFiltros"
                :reload="loadComprobantes"
            >
                <template v-slot:cVenta_canal="{ item }">
                    <template v-if="item.venta_canal == 1">
                        {{ item.venta_mesa1.salon1.nombre }} - {{ item.venta_mesa1.nombre }}
                    </template>
                    <template v-else>
                        {{ item.venta_canal1.nombre }}
                    </template>
                </template>
            </JdTable>
        </div>
    </div>

    <mComprobantePagos
        v-if="useModals.show.mComprobantePagos"
        @pagosModificados="actualizarPagos"
    />

    <mConfigCols v-if="useModals.show.mConfigCols" />
    <mConfigFiltros v-if="useModals.show.mConfigFiltros" />
    <mAnular v-if="useModals.show.mAnular" />
</template>

<script>
import { JdTable, mConfigCols, mConfigFiltros, mAnular } from '@jhuler/components'

import mComprobantePagos from '@/views/reportes/comprobantes/mComprobantePagos.vue'

import { useAuth } from '@/pinia/auth'
import { useVistas } from '@/pinia/vistas'
import { useModals } from '@/pinia/modals'

import { urls, get } from '@/utils/crud'

import dayjs from 'dayjs'

export default {
    components: {
        JdTable,
        mAnular,
        mConfigCols,
        mConfigFiltros,

        mComprobantePagos,
    },
    data: () => ({
        useAuth: useAuth(),
        useVistas: useVistas(),
        useModals: useModals(),
        dayjs,

        vista: {},

        tableName: 'vComprobantesDetallado',
        columns: [
            {
                id: 'comprobante1.fecha_emision',
                title: 'Fecha',
                prop: 'comprobante1.fecha_emision',
                format: 'date',
                type: 'date',
                width: '8rem',
                show: true,
                seek: true,
                sort: true,
            },
            {
                id: 'comprobante1.doc_tipo',
                title: 'Tipo compr.',
                prop: 'comprobante1.doc_tipo1.tipo1.nombre',
                type: 'select',
                mostrar: 'tipo_serie',
                width: '10rem',
                show: true,
                sort: true,
                seek: true,
            },
            {
                id: 'comprobante1.serie',
                title: 'Serie',
                prop: 'comprobante1.serie',
                type: 'text',
                filtrable: false,
                width: '5rem',
                show: true,
                seek: true,
                sort: true,
            },
            {
                id: 'comprobante1.numero',
                title: 'Correlativo',
                prop: 'comprobante1.numero',
                type: 'text',
                width: '7rem',
                show: true,
                seek: true,
                sort: true,
            },
            {
                id: 'articulo1.nombre',
                title: 'Producto',
                prop: 'producto_nombre',
                type: 'text',
                width: '20rem',
                show: true,
                seek: true,
                sort: true,
            },
            {
                id: 'cantidad',
                title: 'Cantidad',
                type: 'number',
                width: '8rem',
                show: true,
                seek: false,
                sort: true,
            },
            {
                id: 'pu',
                title: 'Precio unitario',
                type: 'number',
                format: 'currency',
                moneda: 'S/',
                width: '8rem',
                show: true,
                seek: false,
                sort: true,
            },
            {
                id: 'descuento_mostrar',
                title: 'Descuento',
                filtrable: false,
                width: '8rem',
                show: true,
                seek: false,
                sort: true,
            },
            {
                id: 'total',
                title: 'Monto',
                type: 'number',
                format: 'currency',
                moneda: 'S/',
                filtrable: false,
                width: '8rem',
                show: true,
                seek: false,
                sort: true,
            },
            {
                id: 'comprobante1.estado',
                title: 'Estado',
                prop: 'comprobante1.estado1.nombre',
                type: 'select',
                // format: 'estado',
                width: '8rem',
                show: true,
                seek: false,
                sort: true,
            },
        ],
    }),
    async created() {
        this.vista = this.useVistas.vComprobantesDetallado
        this.initFiltros()
        this.useAuth.setColumns(this.tableName, this.columns)

        if (this.vista.loaded) return

        if (this.useAuth.verifyPermiso('vComprobantesDetallado:listar') == true)
            this.loadComprobantes()
    },
    methods: {
        nombreProducto(item) {
            const articulo = item.articulo1?.nombre || ''
            const variante = item.articulo_variant1?.nombre

            return variante ? `${articulo} ${variante}` : articulo
        },
        initFiltros() {
            this.columns[0].op = 'Está dentro de'
            this.columns[0].val = dayjs().startOf('month').format('YYYY-MM-DD')
            this.columns[0].val1 = dayjs().format('YYYY-MM-DD')
        },
        setQuery() {
            this.vista.qry = {
                fltr: {
                    sucursal: { op: 'Es', val: this.useAuth.sucursal.id },
                },
                incl: ['comprobante1', 'articulo1', 'articulo_variant1'],
                iccl: {
                    comprobante1: {
                        incl: ['doc_tipo1']
                    }
                }
            }

            this.useAuth.updateQuery(this.columns, this.vista.qry)
        },
        async loadComprobantes() {
            this.setQuery()

            this.vista.comprobantes = []
            this.useAuth.setLoading(true, 'Cargando...')
            const res = await get(`${urls.comprobante_items}?qry=${JSON.stringify(this.vista.qry)}`)
            this.useAuth.setLoading(false)
            this.vista.loaded = true

            if (res.code != 0) return

            this.vista.comprobantes = res.data.map((a) => ({
                ...a,
                producto_nombre: this.nombreProducto(a),
            }))
        },

        async openConfigFiltros() {
            await this.loadDatosSistema()

            for (const a of this.columns) {
                if (a.id == 'comprobante1.doc_tipo') a.reload = this.loadComprobanteTipos
                if (a.id == 'comprobante1.estado') a.lista = this.vista.comprobante_estados
            }
            const cols = this.columns

            const send = {
                table: this.tableName,
                cols,
                reload: this.loadComprobantes,
            }

            this.useModals.setModal('mConfigFiltros', 'Filtros', null, send, true)
        },

        async loadDatosSistema() {
            const qry = ['comprobante_estados']

            this.useAuth.setLoading(true, 'Cargando...')
            const res = await get(`${urls.sistema}?qry=${JSON.stringify(qry)}`)
            this.useAuth.setLoading(false)

            if (res.code != 0) return

            Object.assign(this.vista, res.data)
        },
        async loadComprobanteTipos() {
            const qry = {
                fltr: {
                    activo: { op: 'Es', val: true },
                    'sucursal_comprobante_tipos.sucursal': {
                        op: 'Es',
                        val: this.useAuth.sucursal.id,
                    },
                    'sucursal_comprobante_tipos.estado': { op: 'Es', val: true },
                },
                cols: ['tipo', 'serie', 'tipo_serie', 'estandar'],
                incl: ['sucursal_comprobante_tipos'],
                ordr: [['nombre', 'asc']],
            }

            this.vista.comprobante_tipos = []
            this.useAuth.loading = { show: true, text: 'Cargando...' }
            this.vista.comprobanteTiposLoaded = false
            const res = await get(`${urls.comprobante_tipos}?qry=${JSON.stringify(qry)}`)
            this.vista.comprobanteTiposLoaded = true
            this.useAuth.loading = { show: false, text: '' }

            if (res.code != 0) return

            this.vista.comprobante_tipos = res.data
            return this.vista.comprobante_tipos
        },
    },
}
</script>

<style lang="scss" scoped></style>
