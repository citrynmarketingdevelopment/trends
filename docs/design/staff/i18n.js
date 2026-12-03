// Interface copy for the staff prototype in English and Spanish (FR-16).
// Spanish strings are AI-drafted and await Trends approval (OP-16). Staff-entered text is never translated.
const copyRows = [
  // Workspace chrome
  ["skip", "Skip to workspace", "Saltar al espacio de trabajo"],
  ["railNav", "Staff workspace navigation", "Navegación del espacio de trabajo"],
  ["workspace", "Workspace", "Espacio de trabajo"],
  ["departmentsNav", "Departments", "Departamentos"],
  ["styleGuide", "Style guide", "Guía de estilo"],
  ["shop", "Bakersfield shop", "Taller de Bakersfield"],
  ["demo", "Demo workspace", "Espacio de demostración"],
  ["account", "Account", "Cuenta"],
  ["tab.board", "Queue", "Cola"],
  ["tab.intake", "Vehicle intake", "Recepción de vehículos"],
  ["tab.overview", "Shop overview", "Resumen del taller"],
  ["signOutSwitch", "Sign out and switch employee", "Cerrar sesión y cambiar de empleado"],
  ["openAccount", "Account for {name}", "Cuenta de {name}"],
  ["newIntake", "New intake", "Nueva recepción"],
  ["staffTitle", "Trends staff", "Personal de Trends"],
  ["role.manager", "Demo manager", "Gerente de demostración"],
  ["role.intake", "Demo intake worker", "Recepcionista de demostración"],
  ["role.preview", "Department preview", "Vista previa del departamento"],
  ["langName.en", "English", "inglés"],
  ["langName.es", "Spanish", "español"],
  ["lang.saved", "Language changed to English.", "Idioma cambiado a español."],

  // Department board
  ["board.title", "{dept} queue", "Cola de {dept}"],
  ["board.changeDept", "Change department", "Cambiar de departamento"],
  ["board.count.one", "{n} vehicle", "{n} vehículo"],
  ["board.count.other", "{n} vehicles", "{n} vehículos"],
  ["board.readOnly", " · Read-only", " · Solo lectura"],
  ["board.filters", "Filters", "Filtros"],
  ["board.filtered", "Filters ({n})", "Filtros ({n})"],
  ["board.active", "Active vehicles", "Vehículos activos"],
  ["board.quick", "{action} · {vehicle}, RO-{id}", "{action} · {vehicle}, RO-{id}"],
  ["board.sent", "RO-{id} sent to {next}.", "RO-{id} pasó a {next}."],
  ["board.clear", "Clear filters", "Quitar filtros"],
  ["field.department", "Department", "Departamento"],
  ["field.stage", "Stage", "Etapa"],
  ["board.team", "Team and responsibilities", "Equipo y responsabilidades"],
  ["layout", "Layout", "Vista"],
  ["layout.board", "Board", "Tablero"],
  ["layout.list", "List", "Lista"],
  ["search.board", "Search department repairs", "Buscar reparaciones del departamento"],
  ["search.boardPh", "Search repairs", "Buscar reparaciones"],
  ["sort.label", "Sort repairs", "Ordenar reparaciones"],
  ["sort.work", "In progress first", "En proceso primero"],
  ["sort.oldest", "Oldest first", "Más antiguas primero"],
  ["sort.newest", "Newest first", "Más recientes primero"],
  ["sort.vehicle", "Vehicle A–Z", "Vehículo A–Z"],
  ["lanes.all", "All stages", "Todas las etapas"],
  ["lane.queued", "Queued", "En cola"],
  ["lane.progress", "In progress", "En proceso"],
  ["lane.hold", "On hold", "En espera"],
  ["lane.done", "Handed off", "Pasado"],
  ["life.unrouted", "Awaiting Workflow", "Esperando flujo de trabajo"],
  ["life.production", "In Production", "En producción"],
  ["life.review", "Awaiting Final Release", "Esperando liberación final"],
  ["life.ready", "Ready for Pickup", "Listo para recoger"],
  ["life.delivered", "Delivered", "Entregado al cliente"],
  ["empty.noMatches", "No matches", "Sin coincidencias"],
  ["empty.lane", "No repairs here", "No hay reparaciones aquí"],
  ["empty.view", "No repairs match this view.", "Ninguna reparación coincide con esta vista."],
  ["card.overdue", "{time} overdue", "{time} de retraso"],
  ["card.tasks", "{done} of {total} tasks complete", "{done} de {total} tareas completadas"],
  ["card.lastBy", "Last updated by {name}", "Última actualización por {name}"],
  ["card.open", "Open RO-{id}, {vehicle}, {lane}", "Abrir RO-{id}, {vehicle}, {lane}"],
  ["card.at", " at {time}", " a las {time}"],
  ["card.handoffTime", "Handoff time", "Hora del traspaso"],
  ["card.elapsed", "Elapsed time in department", "Tiempo transcurrido en el departamento"],
  ["release.queue", "Final release review", "Revisión de liberación final"],
  ["vehicle.ending", "Vehicle ending {vin}", "Vehículo terminado en {vin}"],
  ["work", "{dept} work", "Trabajo de {dept}"],

  // Order tables
  ["table.caption", "Repair orders", "Órdenes de reparación"],
  ["table.vehicle", "Vehicle / repair order", "Vehículo / orden de reparación"],
  ["table.status", "Status", "Estado"],
  ["table.updated", "Last update", "Última actualización"],
  ["table.updatedShort", "Updated", "Actualizado"],
  ["table.rework", "Rework needed", "Requiere retrabajo"],

  // Admin overview
  ["ov.title", "Shop overview", "Resumen del taller"],
  ["ov.intro", "Department workload and repairs that need a decision.", "Carga de trabajo por departamento y reparaciones que necesitan una decisión."],
  ["ov.process", "Shop process and staff", "Proceso del taller y personal"],
  ["ov.processHint", "Use the activities this repair needs. Mechanical work may move earlier. Complete alignment after related structural and suspension repairs.", "Use las actividades que necesita esta reparación. El trabajo mecánico puede adelantarse. Haga la alineación después de las reparaciones estructurales y de suspensión relacionadas."],
  ["ov.totals", "{a} activities · {d} departments · {p} people", "{a} actividades · {d} departamentos · {p} personas"],
  ["ov.team", "Team", "Equipo"],
  ["ov.openBoard", "Open department board", "Abrir tablero del departamento"],
  ["ov.workload", "Department workload", "Carga por departamento"],
  ["ov.activeVisits", "Active visits", "Visitas activas"],
  ["ov.activity", "Recent activity", "Actividad reciente"],
  ["ov.find", "Find a shop repair", "Buscar una reparación del taller"],
  ["ov.findPh", "Find a repair", "Buscar una reparación"],
  ["ov.filter", "Filter shop repairs", "Filtrar reparaciones del taller"],
  ["ov.bars", "{q} queued, {p} in progress, {h} on hold", "{q} en cola, {p} en proceso, {h} en espera"],
  ["ov.noMatch", "No repairs match this filter.", "Ninguna reparación coincide con este filtro."],
  ["filter.open", "All open orders", "Todas las órdenes abiertas"],
  ["filter.unrouted", "Awaiting workflow", "Esperando flujo de trabajo"],
  ["filter.hold", "On hold", "En espera"],
  ["filter.overdue", "Overdue", "Con retraso"],
  ["filter.review", "Release review", "Revisión de liberación"],
  ["filter.ready", "Ready for pickup", "Listo para recoger"],
  ["filter.delivered", "Delivered", "Entregado al cliente"],
  ["metric.open", "Open repairs", "Reparaciones abiertas"],

  // Staff access (manager)
  ["access.title", "Staff access", "Acceso del personal"],
  ["access.summary", "{n} signed-in devices", "{n} dispositivos con sesión iniciada"],
  ["access.intro", "Staff sign in on their own phones and stay signed in. Sign someone out of all devices when a phone is lost, and disable the account on their last day.", "El personal inicia sesión en su propio teléfono y la sesión no vence. Cierre la sesión en todos los dispositivos si se pierde un teléfono y desactive la cuenta el último día de trabajo."],
  ["access.person", "Employee", "Empleado"],
  ["access.devices", "Signed-in devices", "Dispositivos con sesión"],
  ["access.actions", "Actions", "Acciones"],
  ["access.allDepts", "All departments", "Todos los departamentos"],
  ["access.noDepts", "No department queues", "Sin colas de departamento"],
  ["access.signOutAll", "Sign out of all devices", "Cerrar sesión en todos los dispositivos"],
  ["access.signOutAllFor", "Sign out {name} of all devices", "Cerrar la sesión de {name} en todos los dispositivos"],
  ["access.disable", "Disable account", "Desactivar cuenta"],
  ["access.disableFor", "Disable {name}’s account", "Desactivar la cuenta de {name}"],
  ["access.enable", "Enable account", "Activar cuenta"],
  ["access.enableFor", "Enable {name}’s account", "Activar la cuenta de {name}"],
  ["access.disabled", "Account disabled", "Cuenta desactivada"],
  ["access.self", "You", "Usted"],
  ["access.count.one", "{n} device", "{n} dispositivo"],
  ["access.count.other", "{n} devices", "{n} dispositivos"],
  ["access.signedOutOther", "{name} was signed out of all devices.", "Se cerró la sesión de {name} en todos los dispositivos."],
  ["access.disabledMsg", "{name}’s account is disabled and every session has ended.", "La cuenta de {name} está desactivada y todas sus sesiones terminaron."],
  ["access.enabledMsg", "{name}’s account is enabled. They can sign in again.", "La cuenta de {name} está activada. Puede volver a iniciar sesión."],

  // Vehicle intake
  ["in.intro", "Prepare one or more vehicles. Each gets its own repair order.", "Prepare uno o más vehículos. Cada uno recibe su propia orden de reparación."],
  ["in.details", "Vehicle details", "Datos del vehículo"],
  ["in.edit", "Edit vehicle", "Editar vehículo"],
  ["in.fill", "Fill sample", "Llenar ejemplo"],
  ["f.vin", "VIN", "VIN"],
  ["f.required", "(required)", "(obligatorio)"],
  ["f.optional", "(optional)", "(opcional)"],
  ["f.vinPh", "Enter the vehicle VIN", "Ingrese el VIN del vehículo"],
  ["f.exception", "Manager’s reason for a separate visit", "Motivo del gerente para una visita separada"],
  ["f.customer", "Customer name", "Nombre del cliente"],
  ["f.phone", "Phone", "Teléfono"],
  ["f.email", "Email", "Correo electrónico"],
  ["f.jobType", "Job type", "Tipo de trabajo"],
  ["f.workflow", "Repair workflow", "Flujo de reparación"],
  ["f.language", "Customer’s language", "Idioma del cliente"],
  ["f.consent", "Repair text permission", "Permiso para mensajes de la reparación"],
  ["common.notRecorded", "Not recorded", "No registrado"],
  ["consent.granted", "Verbal permission given", "Permiso verbal otorgado"],
  ["consent.declined", "Customer declined", "El cliente no aceptó"],
  ["consent.script", "Read the consent script", "Leer el guion de consentimiento"],
  ["consent.scriptNote", "Script in {lang} · AI draft awaiting Trends approval (OP-16).", "Guion en {lang} · borrador hecho con IA, pendiente de aprobación de Trends (OP-16)."],
  ["consent.chooseLang", "Choose the customer’s language to read the matching script.", "Elija el idioma del cliente para leer el guion correspondiente."],
  ["in.checklist", "Office check-in checklist", "Lista de recepción de oficina"],
  ["in.checklistHint", "Keep the completed paperwork in the physical jacket. A jacket upload is optional.", "Guarde la documentación completa en la carpeta física. Subir una foto de la carpeta es opcional."],
  ["in.add", "Add to check-in list", "Agregar a la lista de recepción"],
  ["in.save", "Save changes", "Guardar cambios"],
  ["in.cancel", "Cancel edit", "Cancelar edición"],
  ["in.clear", "Clear fields", "Borrar campos"],
  ["in.list", "Check-in list", "Lista de recepción"],
  ["in.checkIn", "Check in vehicles", "Registrar vehículos"],
  ["in.checkInN.one", "Check in {n} vehicle", "Registrar {n} vehículo"],
  ["in.checkInN.other", "Check in {n} vehicles", "Registrar {n} vehículos"],
  ["in.hintEdit", "Save or cancel your edit to check in the list.", "Guarde o cancele la edición para registrar la lista."],
  ["in.hintAdd", "Add the current vehicle or clear the fields to check in the list.", "Agregue el vehículo actual o borre los campos para registrar la lista."],
  ["in.jobInsurance", "Keep the insurer, claim number, adjuster and existing estimate with the jacket or estimating record.", "Guarde la aseguradora, el número de reclamo, el ajustador y el presupuesto existente con la carpeta o el registro de estimación."],
  ["in.jobLater", "You can classify this visit after check-in.", "Puede clasificar esta visita después de la recepción."],
  ["in.assignLater", "Assign later · Awaiting Workflow", "Asignar después · Esperando flujo de trabajo"],
  ["in.openVisit", "Open visit for this VIN:", "Visita abierta para este VIN:"],
  ["in.reviewManager", "Review the existing visit before approving a separate job.", "Revise la visita existente antes de aprobar un trabajo separado."],
  ["in.reviewStaff", "Use the existing order or ask a manager to review a separate job.", "Use la orden existente o pida a un gerente que revise un trabajo separado."],
  ["err.vin", "Enter a 17-character VIN. VINs omit I, O and Q.", "Ingrese un VIN de 17 caracteres. Los VIN no usan I, O ni Q."],
  ["err.vinListed", "This vehicle is already on the check-in list. Edit that entry to make changes.", "Este vehículo ya está en la lista de recepción. Edite esa entrada para hacer cambios."],
  ["err.vinOpen", "An open repair already uses this VIN. Review the existing order.", "Una reparación abierta ya usa este VIN. Revise la orden existente."],
  ["err.exception", "Record why this vehicle needs a separate open order.", "Registre por qué este vehículo necesita una orden abierta separada."],
  ["err.customer", "Enter the customer’s name.", "Ingrese el nombre del cliente."],
  ["err.phone", "Enter the customer’s phone number, including the area code.", "Ingrese el teléfono del cliente, incluido el código de área."],
  ["err.email", "Enter a valid email address or leave this field empty.", "Ingrese un correo válido o deje este campo vacío."],
  ["in.sampleFilled", "Sample vehicle filled in. Choose a workflow or add it to the list.", "Se llenó un vehículo de ejemplo. Elija un flujo de trabajo o agréguelo a la lista."],
  ["in.listUpdated.one", "Check-in list updated. {n} vehicle to check in.", "Lista de recepción actualizada. {n} vehículo por registrar."],
  ["in.listUpdated.other", "Check-in list updated. {n} vehicles to check in.", "Lista de recepción actualizada. {n} vehículos por registrar."],
  ["in.empty", "No vehicles on the list yet", "Todavía no hay vehículos en la lista"],
  ["in.emptyHint", "Add a vehicle from the form. You can review several before checking them in.", "Agregue un vehículo desde el formulario. Puede revisar varios antes de registrarlos."],
  ["in.editAria", "Edit vehicle ending {vin}", "Editar vehículo terminado en {vin}"],
  ["in.removeAria", "Remove vehicle ending {vin}", "Quitar vehículo terminado en {vin}"],
  ["in.recent", "Recent check-ins", "Recepciones recientes"],
  ["in.matching", "Matching check-ins", "Recepciones coincidentes"],
  ["in.find", "Find a previous check-in by vehicle, VIN or order", "Buscar una recepción anterior por vehículo, VIN u orden"],
  ["in.findPh", "Find a check-in", "Buscar una recepción"],
  ["in.noMatch", "No check-ins match this search.", "Ninguna recepción coincide con esta búsqueda."],
  ["in.finishCurrent", "Add the current vehicle to the list or clear the fields before checking in.", "Agregue el vehículo actual a la lista o borre los campos antes de registrar."],
  ["in.reviewVin", "Review the existing visit for this VIN before checking in.", "Revise la visita existente para este VIN antes de registrar."],
  ["in.checkedIn", "Checked in {list}.", "Se registró {list}."],
  ["in.saveFirst", "Save or clear the current vehicle first.", "Primero guarde o borre el vehículo actual."],
  ["in.removed", "Vehicle removed from the check-in list.", "Se quitó el vehículo de la lista de recepción."],

  // Sign-in
  ["login.title", "Staff sign-in", "Inicio de sesión del personal"],
  ["login.intro", "Preview a rostered employee’s department boards, or choose a demo role for intake, management and final release.", "Vea los tableros de un empleado de la lista o elija un rol de demostración para recepción, gerencia y liberación final."],
  ["login.language", "Language", "Idioma"],
  ["login.person", "Employee or demo role", "Empleado o rol de demostración"],
  ["login.with", "Sign in with", "Iniciar sesión con"],
  ["login.phone", "Phone", "Teléfono"],
  ["login.email", "Email", "Correo electrónico"],
  ["login.phoneOnly", "This demo profile uses phone sign-in only.", "Este perfil de demostración solo inicia sesión con teléfono."],
  ["login.verifiedPhone", "Verified phone number", "Número de teléfono verificado"],
  ["login.verifiedEmail", "Verified email address", "Correo electrónico verificado"],
  ["login.code", "Verification code", "Código de verificación"],
  ["login.codeHint", "Use demo code 482610.", "Use el código de demostración 482610."],
  ["login.continue", "Continue", "Continuar"],
  ["login.signIn", "Sign in", "Iniciar sesión"],
  ["login.stays", "You stay signed in on this phone until you sign out.", "Seguirá con la sesión iniciada en este teléfono hasta que la cierre."],
  ["login.note", "All sign-in details are fictional. This offline preview sends no messages. Refresh to restore the example repairs.", "Todos los datos de inicio de sesión son ficticios. Esta vista previa sin conexión no envía mensajes. Actualice la página para restaurar las reparaciones de ejemplo."],
  ["login.errId", "Use the verified sample identifier for the selected employee.", "Use el identificador verificado de ejemplo del empleado seleccionado."],
  ["login.errCode", "Enter the six-digit demo code shown under the field.", "Ingrese el código de demostración de seis dígitos que aparece debajo del campo."],
  ["login.disabled", "This account is disabled. Ask a manager to restore access.", "Esta cuenta está desactivada. Pida a un gerente que restablezca el acceso."],
  ["login.signedIn", "Signed in as {name}.", "Sesión iniciada como {name}."],
  ["login.signedOutAll", "You were signed out of all devices.", "Se cerró su sesión en todos los dispositivos."],
  ["login.groupDemo", "Fictional demo roles", "Roles de demostración ficticios"],
  ["login.groupRoster", "Management roster · department previews", "Lista de gerencia · vistas previas por departamento"],

  // Account panel
  ["acct.title", "Your account", "Su cuenta"],
  ["acct.close", "Close account panel", "Cerrar panel de cuenta"],
  ["acct.language", "Language for your screens", "Idioma de sus pantallas"],
  ["acct.langHint", "Notes and hold reasons appear as staff wrote them.", "Las notas y los motivos de espera aparecen tal como los escribió el personal."],
  ["acct.devices", "Signed-in devices", "Dispositivos con sesión iniciada"],
  ["acct.devicesHint", "Sessions on staff phones do not expire. Sign out of all devices if you lose a phone.", "Las sesiones en los teléfonos del personal no vencen. Cierre la sesión en todos los dispositivos si pierde un teléfono."],
  ["acct.since", "Signed in {date}", "Sesión desde {date}"],
  ["acct.signOut", "Sign out on this phone", "Cerrar sesión en este teléfono"],
  ["device.thisPhone", "This phone", "Este teléfono"],
  ["device.iphone", "iPhone", "iPhone"],
  ["device.android", "Android phone", "Teléfono Android"],
  ["device.computer", "Office computer", "Computadora de la oficina"],

  // Repair order drawer
  ["cmd.start", "Start work", "Iniciar trabajo"],
  ["quick.start", "Start", "Iniciar"],
  ["quick.complete", "Hand off", "Pasar"],
  ["quick.resume", "Resume", "Reanudar"],
  ["cmd.hold", "Place on hold", "Poner en espera"],
  ["cmd.resume", "Resume work", "Reanudar trabajo"],
  ["cmd.complete", "Complete & hand off", "Completar y pasar"],
  ["cmd.attach", "Attach workflow", "Asignar flujo de trabajo"],
  ["cmd.pass", "Pass release review", "Aprobar revisión de liberación"],
  ["cmd.minor", "Pass with minor correction", "Aprobar con corrección menor"],
  ["cmd.fail", "Fail release review", "Rechazar revisión de liberación"],
  ["cmd.rework", "Route for rework", "Enviar a retrabajo"],
  ["cmd.correction", "Return for correction", "Devolver para corrección"],
  ["cmd.withdraw", "Withdraw readiness", "Retirar «listo para recoger»"],
  ["cmd.pickup", "Record pickup", "Registrar entrega"],
  ["cmd.confirmHandoff", "Confirm handoff", "Confirmar traspaso"],
  ["cmd.cancel", "Cancel", "Cancelar"],
  ["prompt.complete", "Send to {next}?", "¿Pasar a {next}?"],
  ["prompt.openTasks.one", "{n} task remains unchecked.", "Queda {n} tarea sin marcar."],
  ["prompt.openTasks.other", "{n} tasks remain unchecked.", "Quedan {n} tareas sin marcar."],
  ["prompt.hold", "Record what is blocking work. The vehicle stays with this department.", "Registre qué está bloqueando el trabajo. El vehículo sigue en este departamento."],
  ["prompt.attach", "The first department will receive this vehicle as soon as you attach the workflow.", "El primer departamento recibirá este vehículo en cuanto asigne el flujo de trabajo."],
  ["prompt.pass", "Confirm you completed the physical final inspection. A passing review marks this vehicle ready for pickup.", "Confirme que completó la inspección física final. Una revisión aprobada marca este vehículo como listo para recoger."],
  ["prompt.minor", "Use this when you fixed a small issue yourself during the inspection. The vehicle becomes ready for pickup without going back to a department. The customer does not see the correction.", "Use esta opción si usted mismo corrigió un detalle menor durante la inspección. El vehículo queda listo para recoger sin volver a un departamento. El cliente no ve la corrección."],
  ["prompt.fail", "Record the inspection finding. Management can then route the vehicle for rework.", "Registre el hallazgo de la inspección. La gerencia podrá enviar el vehículo a retrabajo."],
  ["prompt.rework", "Choose the department responsible for correcting the issue. A fresh release review follows this visit.", "Elija el departamento responsable de corregir el problema. Después de esta visita se hace una nueva revisión de liberación."],
  ["prompt.correction", "Send the finding to the responsible department. The vehicle returns to a fresh Quality Control visit before the remaining work.", "Envíe el hallazgo al departamento responsable. El vehículo vuelve a una nueva visita de Control de calidad antes del trabajo restante."],
  ["prompt.withdraw", "This cancels pickup readiness and flags the front desk to follow up. A fresh release review will be required.", "Esto cancela «listo para recoger» y avisa a recepción para dar seguimiento. Se necesitará una nueva revisión de liberación."],
  ["prompt.pickupDefault", "Confirm payment or billing arrangements.", "Confirme el pago o los acuerdos de facturación."],
  ["prompt.pickup", " Finalize the paperwork, review repairs, care and warranty information, and obtain delivery sign-off at actual handover.", " Complete la documentación, revise las reparaciones y la información de cuidado y garantía, y obtenga la firma de entrega al momento de entregar el vehículo."],
  ["f.publishedWorkflow", "Published workflow", "Flujo de trabajo publicado"],
  ["f.chooseWorkflow", "Choose a workflow", "Elija un flujo de trabajo"],
  ["f.reworkDept", "Rework department", "Departamento de retrabajo"],
  ["f.chooseDept", "Choose department", "Elija un departamento"],
  ["f.alignment", "This correction affects alignment. Add a new Tires / Wheels / Alignment visit after it.", "Esta corrección afecta la alineación. Agregue después una nueva visita de Llantas / Ruedas / Alineación."],
  ["f.reason", "Reason (required)", "Motivo (obligatorio)"],
  ["f.fixNote", "What did you fix? (required)", "¿Qué corrigió? (obligatorio)"],
  ["f.fixHint", "Internal note for the staff history. Whether a note is required awaits Trends approval (OP-15).", "Nota interna para el historial del personal. Si la nota es obligatoria está pendiente de aprobación de Trends (OP-15)."],
  ["f.officeClear", "Required approvals are in hand and the needed parts have arrived and been checked.", "Ya se tienen las aprobaciones necesarias y las piezas llegaron y se revisaron."],
  ["err.reason", "Enter a reason.", "Ingrese un motivo."],
  ["err.fixNote", "Describe what you fixed.", "Describa lo que corrigió."],
  ["d.ro", "RO-{id}", "RO-{id}"],
  ["d.more", "Repair details", "Detalles de la reparación"],
  ["d.checklist", "Checklist", "Lista de tareas"],
  ["in.options", "Contact, workflow & text permission", "Contacto, ruta y permiso para mensajes"],
  ["d.close", "Close repair order", "Cerrar orden de reparación"],
  ["d.orderStatus", "Order status", "Estado de la orden"],
  ["d.completedVisit", "Completed visit", "Visita completada"],
  ["d.deptStage", "Department stage", "Etapa del departamento"],
  ["d.noActive", "No active department", "Sin departamento activo"],
  ["d.failed", "Release review failed. A manager can assign rework.", "La revisión de liberación no se aprobó. Un gerente puede asignar retrabajo."],
  ["d.minorFlag", "Passed with a minor correction: {note}", "Aprobado con corrección menor: {note}"],
  ["d.internal", "Internal · not shown to the customer", "Interno · el cliente no lo ve"],
  ["d.readOnlyDone", "Completed visit · read-only", "Visita completada · solo lectura"],
  ["d.onlyDept", "Only an authorized {dept} worker can update this stage.", "Solo un trabajador autorizado de {dept} puede actualizar esta etapa."],
  ["d.qcHint", "For a correction, document the finding on hold. A manager can return the car to the responsible department.", "Para una corrección, documente el hallazgo con una espera. Un gerente puede devolver el auto al departamento responsable."],
  ["d.officeHint", "Confirm who authorizes the repair and supplements for this job.", "Confirme quién autoriza la reparación y los suplementos de este trabajo."],
  ["d.tasks", "{done}/{total} tasks", "{done}/{total} tareas"],
  ["d.addTask", "Add a task", "Agregar una tarea"],
  ["d.taskDesc", "Task description", "Descripción de la tarea"],
  ["d.addTaskBtn", "Add task", "Agregar tarea"],
  ["d.handedTo", "Handed off to", "Pasado a"],
  ["d.nextDest", "Next destination", "Siguiente destino"],
  ["d.workflow", "Repair workflow", "Flujo de reparación"],
  ["d.revision", "Revision {n}", "Revisión {n}"],
  ["d.returned", "Returned for correction", "Devuelto para corrección"],
  ["d.completed", "Completed", "Completado"],
  ["d.upcoming", "Upcoming", "Próximo"],
  ["d.awaitingWorkflow", "Awaiting a repair workflow.", "Esperando un flujo de reparación."],
  ["d.time", "Department time", "Tiempo en el departamento"],
  ["d.elapsed", "Elapsed", "Transcurrido"],
  ["d.shopHours", "Shop hours", "Horas del taller"],
  ["d.onHold", "On hold", "En espera"],
  ["d.overdue", "Overdue", "Retraso"],
  ["d.photo", "Visit photo", "Foto de la visita"],
  ["d.office", "Office job details · {type}", "Datos de oficina · {type}"],
  ["d.unclassified", "Unclassified", "Sin clasificar"],
  ["d.jobTypeOpt", "Job type (optional)", "Tipo de trabajo (opcional)"],
  ["d.saveJob", "Save job type", "Guardar tipo de trabajo"],
  ["d.classifyLater", "Office can classify the visit when the approval contact is known.", "Oficina puede clasificar la visita cuando se conozca el contacto que aprueba."],
  ["d.contact", "Customer contact", "Contacto del cliente"],
  ["d.texts", "Repair texts: {state}", "Mensajes de la reparación: {state}"],
  ["d.textLang", "Texts and tracker in {lang}", "Mensajes y seguimiento en {lang}"],
  ["d.textLangDefault", "Texts and tracker in English (no preference recorded)", "Mensajes y seguimiento en inglés (sin preferencia registrada)"],
  ["consent.recorded", "Verbal permission recorded", "Permiso verbal registrado"],
  ["consent.none", "No permission recorded", "Sin permiso registrado"],
  ["d.dealer", "Office arranges dealer updates with the authorized contact.", "Oficina coordina las novedades del concesionario con el contacto autorizado."],
  ["d.history", "Activity history", "Historial de actividad"],
  ["d.lastUpdate", "Last update by {name} · {time}", "Última actualización por {name} · {time}"],
  ["d.changed", "This order changed. Reopen it to see the current stage.", "Esta orden cambió. Vuelva a abrirla para ver la etapa actual."],
  ["d.jobSaved", "Job type saved.", "Tipo de trabajo guardado."],
  ["d.taskAdded", "Task added.", "Tarea agregada."],
  ["d.taskUpdated", "Task updated.", "Tarea actualizada."],

  // History entries and announcements. Placeholders hold shop data or staff-entered text.
  ["ev.checkedIn", "Vehicle checked in", "Vehículo recibido"],
  ["ev.consentGranted", "Verbal permission recorded for repair texts ({lang} script)", "Permiso verbal registrado para mensajes de la reparación (guion en {lang})"],
  ["ev.consentDeclined", "Customer declined repair texts", "El cliente no aceptó mensajes de la reparación"],
  ["ev.attached", "Attached {preset} · {dept} queued", "Se asignó {preset} · {dept} en cola"],
  ["ev.received", "{dept} received RO-{id}.", "{dept} recibió RO-{id}."],
  ["ev.completed", "{dept} completed", "Se completó {dept}"],
  ["ev.queued", "{dept} queued", "{dept} en cola"],
  ["ev.started", "{dept} started", "Se inició {dept}"],
  ["ev.workStarted", "{dept} work started.", "Se inició el trabajo en {dept}."],
  ["ev.photo", "{dept} photo added", "Foto agregada en {dept}"],
  ["ev.passed", "Final release review passed", "Revisión de liberación final aprobada"],
  ["ev.passReady", "Final release review passed. Ready for pickup.", "Revisión de liberación final aprobada. Listo para recoger."],
  ["ev.minorPass", "Final release review passed with a minor correction: {note}", "Revisión de liberación final aprobada con corrección menor: {note}"],
  ["ev.fail", "Final review failed: {reason}", "La revisión final no se aprobó: {reason}"],
  ["ev.pickup", "Pickup recorded. Vehicle delivered.", "Entrega registrada. Vehículo entregado al cliente."],
  ["ev.hold", "{dept} on hold: {reason}", "{dept} en espera: {reason}"],
  ["ev.resumedQueue", "{dept} returned to queue.", "{dept} regresó a la cola."],
  ["ev.resumed", "{dept} work resumed.", "Se reanudó el trabajo en {dept}."],
  ["ev.completeNext", "{dept} completed. {next} queued.", "Se completó {dept}. {next} en cola."],
  ["ev.completeReview", "{dept} completed. Awaiting final release review.", "Se completó {dept}. Esperando revisión de liberación final."],
  ["ev.rework", "{dept} queued for rework: {reason}", "{dept} en cola para retrabajo: {reason}"],
  ["ev.withdraw", "Readiness withdrawn; front desk follow-up required. {dept} queued for rework: {reason}", "Se retiró «listo para recoger»; recepción debe dar seguimiento. {dept} en cola para retrabajo: {reason}"],
  ["ev.correction", "QC returned the car for correction. {dept} queued for rework: {reason}", "Control de calidad devolvió el auto para corrección. {dept} en cola para retrabajo: {reason}"],
  ["ev.separate", "Approved separate visit alongside RO-{ids}: {reason}", "Se aprobó una visita separada junto a RO-{ids}: {reason}"],
  ["ev.jobType", "Job type changed to {type}", "Tipo de trabajo cambiado a {type}"],
  ["ev.taskAdded", "Added task: {task}", "Tarea agregada: {task}"],
  ["ev.taskDone", "Completed task: {task}", "Tarea completada: {task}"],
  ["ev.taskReopened", "Reopened task: {task}", "Tarea reabierta: {task}"]
];
const copy = { en: {}, es: {} };
for (const [key, en, es] of copyRows) { copy.en[key] = en; copy.es[key] = es; }

// The verbal consent script follows the customer's language, not the employee's screen language.
const consentScripts = {
  en: "Trends Collision Center can text you a secure link to follow this repair, plus progress updates and a pickup notice. Message and data rates may apply. Reply STOP to opt out or HELP for help. May we text you at this number?",
  es: "Trends Collision Center puede enviarle por mensaje de texto un enlace seguro para seguir esta reparación, además de novedades del progreso y un aviso cuando esté listo para recoger. Pueden aplicarse tarifas de mensajes y datos. Responda STOP para no recibir más mensajes o HELP para obtener ayuda. ¿Podemos enviarle mensajes a este número?"
};
const languageAutonyms = { en: "English", es: "Español" };

let lang = "en";
function t(key, vars = {}) {
  const text = copy[lang][key] ?? copy.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
}
function tn(key, n, vars = {}) { return t(key + (n === 1 ? ".one" : ".other"), { n, ...vars }); }
// A message is a copy key plus values, so history written in one language reads correctly in the other.
function msg(k, v = {}) { return { k, v }; }
function resolveValue(value) {
  if (!value || typeof value !== "object") return value ?? "";
  if ("dept" in value) return value.dept === "release" ? t("release.queue") : deptName(value.dept);
  if ("preset" in value) return presetName(value.preset);
  if ("jobType" in value) return jobTypes[value.jobType] ? jobTypeText(value.jobType, "label") : t("d.unclassified");
  if ("langName" in value) return t("langName." + (value.langName || "en"));
  if ("title" in value) return taskTitle(value);
  if ("k" in value) return say(value);
  return "";
}
function say(message) {
  if (message == null) return "";
  if (typeof message !== "object") return String(message);
  const vars = {};
  for (const [name, value] of Object.entries(message.v || {})) vars[name] = resolveValue(value);
  return t(message.k, vars);
}
function localized(item, field) { return (lang === "es" && item?.[field + "Es"]) || item?.[field] || ""; }
function deptName(key) { return localized(departments[key], "name"); }
function activityLabel(key) { return localized(shopActivities[key], "label"); }
function activityTaskTitles(key) { return lang === "es" ? shopActivities[key].tasksEs : shopActivities[key].tasks; }
function jobTypeText(key, field) { return localized(jobTypes[key], field); }
function presetName(key) { return localized(presets[key], "name"); }
function taskTitle(task) { return (lang === "es" && task.titleEs) || task.title; }
function laneName(key) { return t("lane." + key); }
function lifeName(key) { return t("life." + key); }

const formatters = {};
function formatter(kind) {
  const locale = lang === "es" ? "es-US" : "en-US";
  const options = {
    clock: { hour: "numeric", minute: "2-digit" },
    day: { month: "short", day: "numeric" },
    weekday: { weekday: "short", month: "short", day: "numeric" }
  }[kind];
  return formatters[locale + kind] ??= new Intl.DateTimeFormat(locale, { ...options, timeZone: "America/Los_Angeles" });
}
function fmtClock(ms) { return formatter("clock").format(ms); }
function fmtDay(ms) { return formatter("day").format(ms); }
function fmtWeekday(ms) { return formatter("weekday").format(ms); }

function applyStaticCopy(root = document) {
  document.documentElement.lang = lang;
  for (const node of root.querySelectorAll("[data-t]")) node.textContent = t(node.dataset.t);
  for (const node of root.querySelectorAll("[data-t-placeholder]")) node.placeholder = t(node.dataset.tPlaceholder);
  for (const node of root.querySelectorAll("[data-t-label]")) node.setAttribute("aria-label", t(node.dataset.tLabel));
}
