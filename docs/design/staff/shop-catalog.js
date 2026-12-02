// Management's Bakersfield roster (Staff!C1:N7). Time limits are illustrative demo settings in minutes.
// Spanish names and tasks are AI-drafted configuration text awaiting Trends approval (OP-16).
const departments = {
  office: { name: "Office", nameEs: "Oficina", members: ["Will", "Paul", "Manuel", "Eissa", "Sara", "Enedina"], limit: 240 },
  estimating: { name: "Estimating", nameEs: "Estimación", members: ["Will", "Paul", "Eissa"], limit: 180 },
  disassembly: { name: "R&I Disassembly", nameEs: "R&I Desmontaje", members: ["Ben", "Cesar", "Karlos"], limit: 240 },
  frame: { name: "Frame", nameEs: "Chasis", members: ["Tony"], limit: 300 },
  bodywork: { name: "Bodywork", nameEs: "Carrocería", members: ["Hugo", "Tony"], limit: 300 },
  prep: { name: "Prep", nameEs: "Preparación", members: ["Cristian", "Mario"], limit: 180 },
  paint: { name: "Paint", nameEs: "Pintura", members: ["JJ"], limit: 240 },
  reassembly: { name: "R&I Reassembly", nameEs: "R&I Reensamblaje", members: ["Ben", "Cesar", "Karlos"], limit: 240 },
  mechanical: { name: "Mechanical", nameEs: "Mecánica", members: ["Ronnie"], limit: 240 },
  tires: { name: "Tires / Wheels / Alignment", nameEs: "Llantas / Ruedas / Alineación", members: ["Ronnie", "Victor"], limit: 120 },
  qc: { name: "Quality Control", nameEs: "Control de calidad", members: ["Paul", "Manuel", "Will", "Eissa"], limit: 120 },
  detail: { name: "Detail", nameEs: "Detallado", members: ["Huver", "Carlos", "Daniel"], limit: 120 }
};

// Reference order from Trends Departments. Check-in and delivery use order-level actions.
// The other keys identify routable departments. A preset selects the visits a particular job needs.
const shopActivities = {
  checkin: { team: "office", label: "Office / Vehicle Check-In", labelEs: "Oficina / Recepción del vehículo", tasks: [
    "Identify the customer or dealership contact, vehicle and job type",
    "For insurance, gather the insurer, claim number, adjuster details and any existing estimate",
    "Document condition and intake photos, record mileage and check in the keys",
    "Open the repair order and obtain the necessary authorization"
  ], tasksEs: [
    "Identificar al cliente o al contacto del concesionario, el vehículo y el tipo de trabajo",
    "Para seguros, reunir la aseguradora, el número de reclamo, los datos del ajustador y cualquier presupuesto existente",
    "Documentar el estado y las fotos de recepción, registrar el millaje y recibir las llaves",
    "Abrir la orden de reparación y obtener la autorización necesaria"
  ] },
  estimating: { team: "estimating", label: "Estimating / Initial Inspection", labelEs: "Estimación / Inspección inicial", tasks: [
    "Inspect damage and prepare or review the estimate", "Identify repairs, parts and departments",
    "Run initial diagnostics or a pre-repair scan when applicable", "Submit the estimate for approval"
  ], tasksEs: [
    "Inspeccionar el daño y preparar o revisar el presupuesto", "Identificar reparaciones, piezas y departamentos",
    "Hacer diagnósticos iniciales o un escaneo previo a la reparación cuando corresponda", "Enviar el presupuesto para aprobación"
  ] },
  disassembly: { team: "disassembly", label: "R&I / Disassembly", labelEs: "R&I / Desmontaje", tasks: [
    "Remove and label parts for access", "Inspect and photograph hidden damage",
    "Revise the repair plan for extra parts or labor", "Submit a supplement or revised estimate when needed"
  ], tasksEs: [
    "Quitar y etiquetar piezas para tener acceso", "Inspeccionar y fotografiar el daño oculto",
    "Ajustar el plan de reparación por piezas o mano de obra adicionales", "Enviar un suplemento o presupuesto revisado cuando sea necesario"
  ] },
  office: { team: "office", label: "Office / Approvals and Parts", labelEs: "Oficina / Aprobaciones y piezas", tasks: [
    "Obtain applicable customer, insurer or authorized dealership approval",
    "Order parts and track delivery", "Verify that received parts are correct and undamaged",
    "Release work to the next department when approvals and parts are available"
  ], tasksEs: [
    "Obtener la aprobación del cliente, la aseguradora o el concesionario autorizado, según corresponda",
    "Pedir piezas y dar seguimiento a la entrega", "Verificar que las piezas recibidas sean correctas y estén en buen estado",
    "Pasar el trabajo al siguiente departamento cuando haya aprobaciones y piezas"
  ] },
  frame: { team: "frame", label: "Frame / Structural", labelEs: "Chasis / Estructura", tasks: [
    "Measure and inspect affected structure", "Use the frame machine when required",
    "Repair or replace structural components according to the plan", "Verify measurements before handoff"
  ], tasksEs: [
    "Medir e inspeccionar la estructura afectada", "Usar el banco de chasis cuando sea necesario",
    "Reparar o reemplazar componentes estructurales según el plan", "Verificar las medidas antes de pasar el vehículo"
  ] },
  bodywork: { team: "bodywork", label: "Bodywork", labelEs: "Carrocería", tasks: [
    "Repair dents and repair or replace damaged panels", "Test-fit parts and verify panel gaps and alignment",
    "Inspect completed bodywork before prep"
  ], tasksEs: [
    "Reparar abolladuras y reparar o reemplazar paneles dañados", "Probar el ajuste de las piezas y verificar separaciones y alineación de paneles",
    "Inspeccionar la carrocería terminada antes de preparación"
  ] },
  prep: { team: "prep", label: "Prep", labelEs: "Preparación", tasks: [
    "Sand repaired or replacement panels", "Prime and block-sand as needed",
    "Clean and mask the vehicle", "Inspect surfaces before paint"
  ], tasksEs: [
    "Lijar paneles reparados o de reemplazo", "Aplicar primer y lijar con taco según sea necesario",
    "Limpiar y enmascarar el vehículo", "Inspeccionar las superficies antes de pintar"
  ] },
  paint: { team: "paint", label: "Paint / Refinish", labelEs: "Pintura / Repintado", tasks: [
    "Match the color and prepare paint materials", "Apply sealer, color and clear coat as required",
    "Blend adjacent panels when needed", "Allow the finish to cure and inspect paint quality"
  ], tasksEs: [
    "Igualar el color y preparar los materiales de pintura", "Aplicar sellador, color y barniz según se requiera",
    "Difuminar paneles adyacentes cuando sea necesario", "Dejar curar el acabado e inspeccionar la calidad de la pintura"
  ] },
  reassembly: { team: "reassembly", label: "R&I / Reassembly", labelEs: "R&I / Reensamblaje", tasks: [
    "Reinstall removed trim, lights, handles, bumpers and other components",
    "Replace clips, retainers and hardware as needed", "Verify fitment, gaps and component operation"
  ], tasksEs: [
    "Reinstalar molduras, luces, manijas, defensas y otros componentes retirados",
    "Reemplazar clips, retenedores y piezas de sujeción según sea necesario", "Verificar ajuste, separaciones y funcionamiento de los componentes"
  ] },
  mechanical: { team: "mechanical", label: "Mechanical / Diagnostics", labelEs: "Mecánica / Diagnóstico", tasks: [
    "Repair affected mechanical systems", "Perform post-repair scans and required calibrations",
    "Resolve outstanding issues and verify operation"
  ], tasksEs: [
    "Reparar los sistemas mecánicos afectados", "Hacer escaneos posteriores a la reparación y las calibraciones necesarias",
    "Resolver problemas pendientes y verificar el funcionamiento"
  ] },
  tires: { team: "tires", label: "Tires / Wheels / Alignment", labelEs: "Llantas / Ruedas / Alineación", tasks: [
    "Inspect tires and wheels and make authorized repairs or replacements", "Mount and balance tires as needed",
    "Align after related structural and suspension repairs", "Verify alignment results"
  ], tasksEs: [
    "Inspeccionar llantas y ruedas y hacer las reparaciones o reemplazos autorizados", "Montar y balancear llantas según sea necesario",
    "Alinear después de las reparaciones estructurales y de suspensión relacionadas", "Verificar los resultados de la alineación"
  ] },
  qc: { team: "qc", label: "Quality Control", labelEs: "Control de calidad", tasks: [
    "Compare completed work with the repair order", "Inspect bodywork, paint, fitment and vehicle functions",
    "Verify required scans, calibrations and alignment", "Road-test when appropriate and refer corrections to the responsible department"
  ], tasksEs: [
    "Comparar el trabajo terminado con la orden de reparación", "Inspeccionar carrocería, pintura, ajuste y funciones del vehículo",
    "Verificar los escaneos, calibraciones y alineación requeridos", "Hacer prueba de manejo cuando corresponda y enviar correcciones al departamento responsable"
  ] },
  detail: { team: "detail", label: "Detail / Delivery Preparation", labelEs: "Detallado / Preparación para entrega", tasks: [
    "Wash the exterior and clean the interior", "Remove repair dust, masking and residue",
    "Complete final finish touch-ups", "Check presentation before delivery"
  ], tasksEs: [
    "Lavar el exterior y limpiar el interior", "Quitar polvo de reparación, enmascarado y residuos",
    "Hacer los retoques finales del acabado", "Revisar la presentación antes de la entrega"
  ] },
  delivery: { team: "office", label: "Office / Billing and Delivery", labelEs: "Oficina / Facturación y entrega", tasks: [
    "Finalize the invoice and repair paperwork and confirm payment arrangements",
    "Arrange collection with the authorized contact after a passing final release review",
    "Review repairs and applicable care and warranty information", "Obtain delivery sign-off, release the vehicle and close the order"
  ], tasksEs: [
    "Completar la factura y la documentación de la reparación y confirmar los acuerdos de pago",
    "Coordinar la recolección con el contacto autorizado después de una revisión de liberación final aprobada",
    "Revisar las reparaciones y la información de cuidado y garantía correspondiente", "Obtener la firma de entrega, entregar el vehículo y cerrar la orden"
  ] }
};
const jobTypes = {
  insurance: { label: "Insurance", labelEs: "Seguro",
    approval: "Coordinate the estimate and supplements with the insurer and obtain the customer’s authorization.",
    approvalEs: "Coordinar el presupuesto y los suplementos con la aseguradora y obtener la autorización del cliente.",
    delivery: "Confirm insurer payment and any applicable deductible.", deliveryEs: "Confirmar el pago de la aseguradora y cualquier deducible aplicable." },
  dealership: { label: "Dealership", labelEs: "Concesionario",
    approval: "Obtain approval from the dealership’s authorized contact.", approvalEs: "Obtener la aprobación del contacto autorizado del concesionario.",
    delivery: "Confirm dealership billing and arrange collection through the authorized dealership contact.",
    deliveryEs: "Confirmar la facturación del concesionario y coordinar la recolección con su contacto autorizado." },
  outOfPocket: { label: "Out-of-pocket", labelEs: "Pago directo",
    approval: "Obtain the customer’s approval for the estimate and any additional repairs.", approvalEs: "Obtener la aprobación del cliente para el presupuesto y cualquier reparación adicional.",
    delivery: "Confirm customer payment.", deliveryEs: "Confirmar el pago del cliente." }
};

const rosterNames = [...new Set(Object.values(departments).flatMap(team => team.members))].sort();
const rosterPreviews = rosterNames.map((name, index) => ({
  id: "roster-" + name.toLowerCase(), name, role: "role.preview",
  departments: Object.keys(departments).filter(key => departments[key].members.includes(name)),
  phone: "(661) 555-" + String(170 + index).padStart(4, "0")
}));
