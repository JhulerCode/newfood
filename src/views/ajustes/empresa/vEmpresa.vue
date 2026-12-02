<template>
    <div class="vista vista-fill">
        <div class="head">
            <strong>Empresa</strong>

            <div class="buttons">
                <JdButton
                    text="Recargar"
                    tipo="2"
                    @click="loadEmpresa"
                    v-if="useAuth.verifyPermiso('vEmpresa:ver') && !vista.is_editing"
                />

                <JdButton
                    text="Editar"
                    @click="edit"
                    v-if="useAuth.verifyPermiso('vEmpresa:editar') && !vista.is_editing"
                />

                <JdButton text="Cancelar" tipo="2" @click="cancelEdit" v-if="vista.is_editing" />

                <JdButton
                    text="Modificar"
                    @click="modificar"
                    v-if="useAuth.verifyPermiso('vEmpresa:editar') && vista.is_editing"
                />
            </div>
        </div>

        <div class="container-datos">
            <div class="card datos-fiscales">
                <strong style="grid-column: 1/3">Datos fiscales</strong>

                <JdInput
                    label="RUC"
                    :nec="true"
                    v-model="vista.empresa.ruc"
                    style="grid-column: 1/3"
                    :disabled="true"
                />

                <JdInput
                    label="Razón social"
                    :nec="true"
                    v-model="vista.empresa.razon_social"
                    style="grid-column: 1/5"
                    :disabled="true"
                />

                <JdInput
                    label="Nombre comercial"
                    :nec="true"
                    v-model="vista.empresa.nombre_comercial"
                    style="grid-column: 1/5"
                    :disabled="!vista.is_editing"
                />

                <JdInput
                    label="Domicilio fiscal"
                    :nec="true"
                    v-model="vista.empresa.domicilio_fiscal"
                    style="grid-column: 1/5"
                    :disabled="!vista.is_editing"
                />

                <JdInput
                    label="Ubigeo"
                    :nec="true"
                    v-model="vista.empresa.ubigeo"
                    style="grid-column: 1/4"
                    :disabled="!vista.is_editing"
                />

                <!-- <JdInput
                    label="Distrito"
                    :nec="true"
                    v-model="vista.empresa.distrito"
                    style="grid-column: 1/4"
                />

                <JdInput
                    label="Provincia"
                    :nec="true"
                    v-model="vista.empresa.provincia"
                    style="grid-column: 1/4"
                />

                <JdInput
                    label="Departamento"
                    :nec="true"
                    v-model="vista.empresa.departamento"
                    style="grid-column: 1/4"
                /> -->

                <!-- El IGV se configura desde el panel de administración -->
                <JdInput
                    label="Impuesto (%)"
                    :nec="true"
                    type="number"
                    v-model="vista.empresa.igv_porcentaje"
                    style="grid-column: 1/4"
                    :disabled="true"
                />
            </div>

            <div class="card datos-secundarios">
                <strong>Datos generales</strong>

                <JdInput
                    label="Teléfono"
                    :nec="true"
                    v-model="vista.empresa.telefono"
                    :disabled="!vista.is_editing"
                />

                <JdInput
                    label="Correo"
                    :nec="true"
                    v-model="vista.empresa.correo"
                    :disabled="!vista.is_editing"
                />

                <JdInputFile
                    label="Logo"
                    accept="image/*"
                    v-model="vista.empresa.logo"
                    @handleFile="
                        (file, blob) => ((vista.empresa.archivo = file), (vista.blob = blob))
                    "
                    @deleteFile="((vista.empresa.archivo = null), (vista.blob = null))"
                    :disabled="!vista.is_editing"
                />
            </div>

            <div v-if="vista.empresa.archivo || vista.empresa.foto" class="empresa-logo">
                <img
                    :src="vista.blob"
                    :alt="'logo-' + vista.empresa.razon_social"
                    v-if="vista.empresa.archivo"
                />
                <img
                    :src="vista.empresa.foto.url"
                    :alt="'logo-' + vista.empresa.razon_social"
                    v-else
                />
            </div>
        </div>
    </div>

    <mEmpresaCdt v-if="useModals.show.mEmpresaCdt" />
</template>

<script>
import { JdButton, JdInput, JdInputFile } from '@jhuler/components'
import mEmpresaCdt from './mEmpresaCdt.vue'

import { useAuth } from '@/pinia/auth'
import { useVistas } from '@/pinia/vistas'
import { useModals } from '@/pinia/modals'

import { urls, get, patch } from '@/utils/crud'
import { incompleteData } from '@/utils/mine'
import { jmsg } from '@/utils/swal'
import { normalizeFeatures } from '@/utils/menuFeatures'

export default {
    components: {
        JdButton,
        JdInput,
        JdInputFile,
        // JdInputPassword,
        mEmpresaCdt,
    },
    data: () => ({
        useAuth: useAuth(),
        useVistas: useVistas(),
        useModals: useModals(),
        urls,

        vista: {},
    }),
    created() {
        this.vista = this.useVistas.vEmpresa

        if (this.vista.loaded) {
            this.shapeFeatures()
            return
        }

        this.vista.empresa = { features: normalizeFeatures({}) }
        if (this.useAuth.verifyPermiso('vEmpresa:ver') == true) this.loadEmpresa()
    },
    methods: {
        async loadEmpresa() {
            this.useAuth.setLoading(true, 'Cargando...')
            const res = await get(`${urls.empresas}/uno/${this.useAuth.empresa.id}`)
            this.useAuth.setLoading(false)
            this.vista.loaded = true

            if (res.code != 0) return

            this.vista.empresa = res.data
            this.shapeFeatures()
        },

        edit() {
            this.shapeFeatures()
            this.vista.is_editing = true
        },
        cancelEdit() {
            this.vista.is_editing = false
        },
        checkDatos() {
            const props = [
                'nombre_comercial',

                'domicilio_fiscal',
                'ubigeo',

                'telefono',
                'correo',
                // 'logo',
            ]

            if (incompleteData(this.vista.empresa, props)) {
                jmsg('warning', 'Ingrese los datos necesarios')
                return true
            }

            return false
        },
        shapeDatos() {
            this.shapeFeatures()
            if (this.vista.empresa.archivo) this.vista.empresa.formData = true
        },
        shapeFeatures() {
            if (!this.vista.empresa) this.vista.empresa = {}
            this.vista.empresa.features = normalizeFeatures(this.vista.empresa.features)
        },
        async modificar() {
            if (this.checkDatos()) return
            this.shapeDatos()

            this.useAuth.setLoading(true, 'Cargando...')
            const res = await patch(urls.empresas, this.vista.empresa)
            this.useAuth.setLoading(false)

            if (res.code != 0) return

            // this.vista.empresa = res.data
        },

        // subirCdt() {
        //     this.useModals.setModal(
        //         'mEmpresaCdt',
        //         'Subir certificado digital tributario',
        //         null,
        //         this.vista.empresa,
        //     )
        // },
    },
}
</script>

<style lang="scss" scoped>
.container-datos {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    // display: flex;
    // flex-wrap: wrap;
    gap: 2rem;
    overflow-y: auto;

    .datos-fiscales {
        display: grid;
        // grid-template-columns: repeat(4, 6rem);
        gap: 0.5rem;
        height: fit-content;
    }

    .datos-secundarios {
        display: grid;
        // grid-template-columns: 20rem;
        gap: 0.5rem;
        // align-items: flex-start;
        height: fit-content;
    }

    .empresa-logo {
        height: fit-content;
        // width: 100%;
        padding: 0.5rem;
        box-shadow: 0 0 0.5rem var(--shadow-color);
        margin: 0.5rem 0.5rem 0 0.5rem;

        img {
            width: 100%;
            border-radius: 0.5rem;
        }
    }
}

@media (max-width: 540px) {
    .container-datos {
        grid-template-columns: 1fr;
        gap: 2rem;

        .datos-fiscales {
            grid-template-columns: 100%;

            > * {
                grid-column: 1/2 !important;
            }
        }
    }
}
</style>
