<template>
    <JdModal
        modal="mVariantPreciosSemana"
        :buttons="buttons"
        @button-click="(action) => this[action]()"
    >
        <p class="mrg-btm1">
            Precio estandar: S/{{ variant.price ?? articulo.precio_venta }}
            <span v-if="variant.nombre"> — {{ variant.nombre }}</span>
        </p>

        <JdTable
            :columns="columns"
            :datos="precios_semana"
            :seeker="false"
            :download="false"
            @onChange="runMethod"
        >
        </JdTable>
    </JdModal>
</template>

<script>
import { JdModal, JdTable } from '@jhuler/components'

import { useAuth } from '@/pinia/auth'
import { useModals } from '@/pinia/modals'

import { urls, patch } from '@/utils/crud'

const DIAS_SEMANA = [
    'DOMINGO',
    'LUNES',
    'MARTES',
    'MIÉRCOLES',
    'JUEVES',
    'VIERNES',
    'SÁBADO',
]

export default {
    components: {
        JdModal,
        JdTable,
    },
    data: () => ({
        useAuth: useAuth(),
        useModals: useModals(),

        modal: {},
        articulo: {},
        variant: {},
        precios_semana: [],

        columns: [
            {
                id: 'dia',
                title: 'Día',
                width: '10rem',
                show: true,
            },
            {
                id: 'pu',
                title: 'Precio unitario',
                input: true,
                type: 'number',
                width: '6rem',
                show: true,
            },
        ],

        buttons: [{ text: 'Actualizar', action: 'modificar', show: true }],
    }),
    created() {
        this.modal = this.useModals.mVariantPreciosSemana

        const item = this.modal.item || {}
        this.variant = item.variant || item
        this.articulo = item.articulo || {}

        this.precios_semana = this.normalize(
            this.variant.precios_semana || this.articulo.precios_semana,
        )
    },
    methods: {
        normalize(value) {
            const byDay = new Map()

            if (Array.isArray(value)) {
                for (const item of value) {
                    byDay.set(Number(item.id), item)
                }
            }

            return DIAS_SEMANA.map((dia, id) => ({
                id,
                dia,
                pu: byDay.get(id)?.pu ?? null,
            }))
        },
        runMethod(method, item) {
            this[method](item)
        },
        shapeDatos() {
            for (const item of this.precios_semana) {
                if (item.pu === '') item.pu = null
            }
        },
        async modificar() {
            this.shapeDatos()

            this.useAuth.setLoading(true, 'Modificando...')
            const res = await patch(`${urls.articulos}/variants`, {
                id: this.variant.id,
                precios_semana: this.precios_semana,
            })
            this.useAuth.setLoading(false)

            if (res.code != 0) return

            this.variant.precios_semana = res.data.precios_semana
            this.useModals.show.mVariantPreciosSemana = false
        },
    },
}
</script>

<style lang="scss" scoped></style>
