// Management's Bakersfield roster (Staff!C1:N7). Time limits are illustrative demo settings in minutes.
const departments = {
  office: { name: "Office", members: ["Will", "Paul", "Manuel", "Eissa", "Sara", "Enedina"], limit: 240 },
  estimating: { name: "Estimating", members: ["Will", "Paul", "Eissa"], limit: 180 },
  disassembly: { name: "R&I Disassembly", members: ["Ben", "Cesar", "Karlos"], limit: 240 },
  frame: { name: "Frame", members: ["Tony"], limit: 300 },
  bodywork: { name: "Bodywork", members: ["Hugo", "Tony"], limit: 300 },
  prep: { name: "Prep", members: ["Cristian", "Mario"], limit: 180 },
  paint: { name: "Paint", members: ["JJ"], limit: 240 },
  reassembly: { name: "R&I Reassembly", members: ["Ben", "Cesar", "Karlos"], limit: 240 },
  mechanical: { name: "Mechanical", members: ["Ronnie"], limit: 240 },
  tires: { name: "Tires / Wheels / Alignment", members: ["Ronnie", "Victor"], limit: 120 },
  qc: { name: "Quality Control", members: ["Paul", "Manuel", "Will", "Eissa"], limit: 120 },
  detail: { name: "Detail", members: ["Huver", "Carlos", "Daniel"], limit: 120 }
};

// Reference order from Trends Departments. Check-in and delivery use order-level actions.
// The other keys identify routable departments. A preset selects the visits a particular job needs.
const shopActivities = {
  checkin: { team: "office", label: "Office / Vehicle Check-In", tasks: [
    "Identify the customer or dealership contact, vehicle and job type",
    "For insurance, gather the insurer, claim number, adjuster details and any existing estimate",
    "Document condition and intake photos, record mileage and check in the keys",
    "Open the repair order and obtain the necessary authorization"
  ] },
  estimating: { team: "estimating", label: "Estimating / Initial Inspection", tasks: [
    "Inspect damage and prepare or review the estimate", "Identify repairs, parts and departments",
    "Run initial diagnostics or a pre-repair scan when applicable", "Submit the estimate for approval"
  ] },
  disassembly: { team: "disassembly", label: "R&I / Disassembly", tasks: [
    "Remove and label parts for access", "Inspect and photograph hidden damage",
    "Revise the repair plan for extra parts or labor", "Submit a supplement or revised estimate when needed"
  ] },
  office: { team: "office", label: "Office / Approvals and Parts", tasks: [
    "Obtain applicable customer, insurer or authorized dealership approval",
    "Order parts and track delivery", "Verify that received parts are correct and undamaged",
    "Release work to the next department when approvals and parts are available"
  ] },
  frame: { team: "frame", label: "Frame / Structural", tasks: [
    "Measure and inspect affected structure", "Use the frame machine when required",
    "Repair or replace structural components according to the plan", "Verify measurements before handoff"
  ] },
  bodywork: { team: "bodywork", label: "Bodywork", tasks: [
    "Repair dents and repair or replace damaged panels", "Test-fit parts and verify panel gaps and alignment",
    "Inspect completed bodywork before prep"
  ] },
  prep: { team: "prep", label: "Prep", tasks: [
    "Sand repaired or replacement panels", "Prime and block-sand as needed",
    "Clean and mask the vehicle", "Inspect surfaces before paint"
  ] },
  paint: { team: "paint", label: "Paint / Refinish", tasks: [
    "Match the color and prepare paint materials", "Apply sealer, color and clear coat as required",
    "Blend adjacent panels when needed", "Allow the finish to cure and inspect paint quality"
  ] },
  reassembly: { team: "reassembly", label: "R&I / Reassembly", tasks: [
    "Reinstall removed trim, lights, handles, bumpers and other components",
    "Replace clips, retainers and hardware as needed", "Verify fitment, gaps and component operation"
  ] },
  mechanical: { team: "mechanical", label: "Mechanical / Diagnostics", tasks: [
    "Repair affected mechanical systems", "Perform post-repair scans and required calibrations",
    "Resolve outstanding issues and verify operation"
  ] },
  tires: { team: "tires", label: "Tires / Wheels / Alignment", tasks: [
    "Inspect tires and wheels and make authorized repairs or replacements", "Mount and balance tires as needed",
    "Align after related structural and suspension repairs", "Verify alignment results"
  ] },
  qc: { team: "qc", label: "Quality Control", tasks: [
    "Compare completed work with the repair order", "Inspect bodywork, paint, fitment and vehicle functions",
    "Verify required scans, calibrations and alignment", "Road-test when appropriate and refer corrections to the responsible department"
  ] },
  detail: { team: "detail", label: "Detail / Delivery Preparation", tasks: [
    "Wash the exterior and clean the interior", "Remove repair dust, masking and residue",
    "Complete final finish touch-ups", "Check presentation before delivery"
  ] },
  delivery: { team: "office", label: "Office / Billing and Delivery", tasks: [
    "Finalize the invoice and repair paperwork and confirm payment arrangements",
    "Arrange collection with the authorized contact after a passing final release review",
    "Review repairs and applicable care and warranty information", "Obtain delivery sign-off, release the vehicle and close the order"
  ] }
};
const jobTypes = {
  insurance: { label: "Insurance", approval: "Coordinate the estimate and supplements with the insurer and obtain the customer’s authorization.", delivery: "Confirm insurer payment and any applicable deductible." },
  dealership: { label: "Dealership", approval: "Obtain approval from the dealership’s authorized contact.", delivery: "Confirm dealership billing and arrange collection through the authorized dealership contact." },
  outOfPocket: { label: "Out-of-pocket", approval: "Obtain the customer’s approval for the estimate and any additional repairs.", delivery: "Confirm customer payment." }
};

const rosterNames = [...new Set(Object.values(departments).flatMap(team => team.members))].sort();
const rosterPreviews = rosterNames.map((name, index) => ({
  id: "roster-" + name.toLowerCase(), name, role: "Department preview",
  departments: Object.keys(departments).filter(key => departments[key].members.includes(name)),
  phone: "(661) 555-" + String(170 + index).padStart(4, "0")
}));
