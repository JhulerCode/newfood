<template>
    <JdModal
        modal="mVariantPreciosCanal"
        :buttons="buttons"
        @button-click="(action) => this[action]()"
    >
        <p class="mrg-btm1">
            <strong>{{ nombreProducto }}</strong>
            <span> — Precio base: S/{{ precioBase }}</span>
        </p>

        <div class="precio-canal-head">
            <JdSelect
                label="Sucursal"
                :nec="true"
                :lista="sucursales"
                mostrar="codigo"
                v-model="sucursal"
            />

            <JdSelect
                label="Canal de venta"
                :nec="true"
                :lista="canales"
                v-model="canal"
            />
        </div>

        <JdInput
            label="Precio estándar del canal"
            type="number"
            v-model="estandar"
            class="mrg-top1"
        />
        <small class="precio-canal-help">
            Vacío = hereda el precio base. Las promociones por día son opcionales.
        </small>

        <JdTable
            class="mrg-top1"
            :columns="columns"
            :datos="dias"
            :seeker="false"
            :download="false"
        >
        </JdTable>

        <JdSwitch
            class="mrg-top1"
            label="Aplicar a todas las sucursales activas"
            v-model="aplicarSucursales"
        />
    </JdModal>
</template>

<script>
import { JdModal, JdTable, JdSelect, JdSwitch, JdInput } from '@jhuler/components'

import { useAuth } from '@/pinia/auth'
import { useModals } from '@/pinia/modals'

import { urls, get, post } from '@/utils/crud'
import { normalizarPreciosSemana } from '@/utils/precios'

export default {
    components: {
        JdModal,
        JdTable,
        JdSelect,
        JdSwitch,
        JdInput,
    },
    data: () => ({
        useAuth: useAuth(),
        useModals: useModals(),

        modal: {},
        articulo: {},
        variant: {},

        sucursales: [],
        canales: [],

        sucursal: null,
        canal: '1',
        estandar: null,
        dias: [],
        aplicarSucursales: false,

        precios: {},

        columns: [
            { id: 'dia', title: 'Día', width: '10rem', show: true },
            {
                id: 'pu',
                title: 'Precio promocional',
                input: true,
                type: 'number',
                width: '8rem',
                show: true,
            },
        ],

        buttons: [{ text: 'Guardar', action: 'guardar', show: true }],
    }),
    computed: {
        nombreProducto() {
            const nombre = this.articulo?.nombre || 'Producto'
            return this.variant?.nombre ? `${nombre} ${this.variant.nombre}` : nombre
        },
        precioBase() {
            return this.articulo?.variants_different_prices
                ? this.variant?.price
                : this.articulo?.precio_venta
        },
    },
    watch: {
        sucursal() {
            this.aplicarSeleccion()
        },
        canal() {
            this.aplicarSeleccion()
        },
    },
    async created() {
        this.modal = this.useModals.mVariantPreciosCanal

        const item = this.modal.item || {}
        this.variant = item.variant || item
        this.articulo = item.articulo || {}

        this.sucursales = (this.useAuth.empresa?.sucursales || []).filter(
            (sucursal) => sucursal.activo != false,
        )
        this.sucursal =
            this.sucursales.find((sucursal) => sucursal.id == this.useAuth.sucursal?.id)?.id ||
            this.sucursales[0]?.id ||
            null

        await this.loadCanales()
        await this.loadPrecios()
        this.aplicarSeleccion()
    },
    methods: {
        async loadCanales() {
            const res = await get(`${urls.sistema}?qry=${JSON.stringify(['venta_canales'])}`)
            if (res.code != 0) return

            this.canales = res.data.venta_canales || []
            if (!this.canales.some((a) => a.id == this.canal)) {
                this.canal = this.canales[0]?.id || '1'
            }
        },
        async loadPrecios() {
            this.precios = {}

            this.useAuth.setLoading(true, 'Cargando...')
            const res = await get(
                `${urls.articulos}/precios-canal?articulo_variant=${encodeURIComponent(this.variant.id)}`,
            )
            this.useAuth.setLoading(false)

            if (res.code != 0) return

            for (const row of res.data || []) {
                const key = `${row.sucursal}:${row.canal}`
                if (!this.precios[key]) {
                    this.precios[key] = { estandar: null, dias: normalizarPreciosSemana([]) }
                }

                if (row.dia === null || row.dia === undefined) {
                    this.precios[key].estandar = Number(row.precio)
                } else {
                    const dia = this.precios[key].dias.find((item) => item.id == row.dia)
                    if (dia) dia.pu = Number(row.precio)
                }
            }
        },
        aplicarSeleccion() {
            const key = `${this.sucursal}:${this.canal}`
            const config = this.precios[key] || {}

            this.estandar = config.estandar ?? null
            this.dias = normalizarPreciosSemana(config.dias)
        },
        shapeDatos() {
            for (const item of this.dias) {
                if (item.pu === '') item.pu = null
            }

            if (this.estandar === '') this.estandar = null
        },
        async guardar() {
            this.shapeDatos()

            this.useAuth.setLoading(true, 'Guardando...')
            const res = await post(`${urls.articulos}/precios-canal`, {
                sucursal: this.sucursal,
                articulo: this.articulo.id || this.variant.articulo,
                articulo_variant: this.variant.id,
                canal: this.canal,
                estandar: this.estandar,
                dias: this.dias,
                aplicar_sucursales: this.aplicarSucursales,
            })
            this.useAuth.setLoading(false)

            if (res.code != 0) return

            await this.loadPrecios()
            this.aplicarSeleccion()
            this.useModals.show.mVariantPreciosCanal = false
        },
    },
}
</script>

<style lang="scss" scoped>
.precio-canal-head {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
}

.precio-canal-help {
    display: block;
    color: var(--text-color2);
    margin-top: 0.25rem;
}
</style>
