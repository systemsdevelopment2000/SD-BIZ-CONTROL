export const SEGMENTOS_DOCUMENTOS = [
    {
        titulo: 'Documentos personales',
        documentos: [
            'Copia de la cédula de identidad (legible, ampliada)',
            'Copia del RIF personal (SENIAT, vigente)',
            'Dos (2) fotografías tipo carnet, fondo blanco',
            'Copia de la partida de nacimiento',
            'Copia de la constancia de residencia o carta de domicilio',
            'Copia de la licencia de conducir (si aplica)',
            'Copia del certificado de no antecedentes penales (si aplica)',
        ],
    },
    {
        titulo: 'Documentos académicos y laborales',
        documentos: [
            'Copia del título obtenido (bachiller, técnico o universitario)',
            'Copia de las notas certificadas del último grado cursado',
            'Copia de los certificados de cursos, talleres y capacitaciones',
            'Currículum vitae actualizado',
            'Copia de las constancias de trabajo de empleos anteriores',
            'Copia de dos (2) referencias personales con teléfono de contacto',
            'Copia del colegio o gremio profesional (si aplica)',
        ],
    },
    {
        titulo: 'Documentos de salud',
        documentos: [
            'Copia del certificado médico de salud pre-empleo (vigente)',
            'Copia del examen médico ocupacional del cargo a desempeñar',
            'Copia de la constancia del tipo de sangre y factor RH',
            'Copia de la constancia o carnet de vacunación',
            'Copia del informe médico de enfermedad preexistente (si aplica)',
            'Copia del informe médico de alergias declaradas (si aplica)',
            'Copia del certificado de discapacidad CONAPDIS (si aplica)',
        ],
    },
    {
        titulo: 'Documentos de matrimonio y carga familiar',
        documentos: [
            'Copia del acta de matrimonio',
            'Copia de la constancia de concubinato o unión estable de hecho (si aplica)',
            'Copia de la cédula del cónyuge o pareja',
            'Copia de la partida de nacimiento de cada hijo',
            'Copia de la cédula de los hijos mayores de nueve (9) años',
            'Copia de la constancia de estudios de cada hijo en edad escolar',
            'Copia de la cédula de los padres a cargo (si aplica)',
            'Copia del acta de defunción del cónyuge (si aplica)',
        ],
    },
];
export function todosLosDocumentos() {
    return SEGMENTOS_DOCUMENTOS.flatMap((s) => s.documentos);
}
export function totalDocumentos() {
    return todosLosDocumentos().length;
}
