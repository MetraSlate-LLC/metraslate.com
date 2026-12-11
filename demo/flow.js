/*
  Standard by MetraSlate: clickable demo flow.

  To swap a screen: drop new files in screens/ named <file>-dark.webp and
  <file>-light.webp, then fix that screen's `ref` and hotspots below.
  Hotspots are boxes in the pixel space of `ref` ([width, height]), written as
  [left, top, right, bottom]. Measure them on any copy of the screen at that
  scale; the demo turns them into percentages, so the image size can change.

  To add a screen: add an entry to SCREENS, then point a hotspot at its id.
  `to` can be a screen id, or "cert" for the sample certificate.
  In TOUR, `hintAt` places the hint pill: "above", "below", or [x, y] in
  the screen's `ref` pixels (the pill centers there). Left out, it goes below.
*/
(function () {
  // Sidebar shared by most screens (1600 px wide captures)
  var SIDE = [
    { r: [6, 6, 54, 58], to: "my-day", label: "My Profile" },
    { r: [6, 62, 54, 114], to: "pipeline", label: "Sales" },
    { r: [6, 118, 54, 170], to: "lab-floor", label: "Lab Floor" },
    { r: [6, 230, 54, 292], to: "quality", label: "Quality Management" },
    { r: [6, 296, 54, 348], to: "automation", label: "Automation" },
    { r: [6, 352, 54, 404], to: "logistics", label: "Logistics" },
    { r: [6, 408, 54, 460], to: "records", label: "Records" },
    { r: [6, 522, 54, 586], to: "store", label: "Company Show" }
  ];
  var DOCK = [
    { r: [92, 508, 138, 530], to: "mail", label: "Mail" },
    { r: [146, 508, 198, 530], to: "chat", label: "Chat" }
  ];
  var CUSTOMER_TABS = [
    { r: [244, 152, 309, 178], to: "equipment", label: "Equipment" },
    { r: [321, 152, 387, 178], to: "customer-docs", label: "Documents" },
    { r: [466, 152, 557, 178], to: "portal", label: "Customer Portal" },
    { r: [765, 152, 832, 178], to: "call-history", label: "Call History" }
  ];
  // Screens whose Mail and Chat bar sits at another height: dockAt(centerY, chatRight)
  function dockAt(y, chatRight) {
    return [
      { r: [92, y - 11, 138, y + 11], to: "mail", label: "Mail" },
      { r: [146, y - 11, chatRight || 198, y + 11], to: "chat", label: "Chat" }
    ];
  }
  function app(list, dock) { return SIDE.concat(dock || DOCK, list || []); }

  var SCREENS = {
    "my-day": {
      file: "my-day", ref: [2000, 940], title: "My Day", group: "Technician",
      spots: [
        { id: "resume", r: [575, 446, 710, 501], to: "work-order", label: "Resume the job" },
        { r: [96, 756, 1984, 799], to: "work-order", label: "Open work order SY-WO-900103" },
        { r: [521, 14, 634, 46], to: "store", label: "Employee Store" },
        { r: [221, 681, 304, 714], to: "equipment", label: "Equipment" },
        { r: [311, 681, 394, 714], to: "customer-docs", label: "Customers" },
        { r: [401, 681, 491, 714], to: "certificates", label: "Certificates" },
        { r: [111, 633, 174, 662], to: "mail", label: "Mail" },
        { r: [181, 633, 246, 662], to: "chat", label: "Chat" },
        { r: [4, 8, 74, 74], to: "my-day", label: "My Profile" },
        { r: [4, 80, 74, 146], to: "lab-floor", label: "Lab Floor" },
        { r: [4, 220, 74, 299], to: "quality", label: "Quality Management" },
        { r: [4, 304, 74, 369], to: "automation", label: "Automation" },
        { r: [4, 374, 74, 440], to: "logistics", label: "Logistics" },
        { r: [4, 444, 74, 510], to: "records", label: "Records" },
        { r: [4, 586, 74, 662], to: "store", label: "Company Show" }
      ]
    },
    "work-order": {
      file: "02-work-order", ref: [1600, 823], title: "Work Order", group: "Lab",
      spots: app([
        { id: "queue", r: [1080, 436, 1190, 466], to: "lab-floor", label: "Open Work Queue" },
        { id: "bill", r: [1172, 248, 1218, 284], to: "customer-docs", label: "Bill" }
      ])
    },
    "lab-floor": {
      file: "03-lab-floor", ref: [1600, 823], title: "Lab Floor", group: "Lab",
      spots: app([
        { id: "certified", r: [986, 321, 1254, 349], to: "certificates", label: "Certified" },
        { r: [501, 406, 676, 430], to: "certificates", label: "Certificates" }
      ])
    },
    "certificates": {
      file: "21-certificates", ref: [1600, 752], title: "Certificates", group: "Quality",
      spots: app([
        { id: "release", r: [222, 194, 296, 230], to: "cert", label: "Release" },
        { r: [76, 604, 1584, 640], to: "cert", label: "Open certificate C-2026-0431" },
        { r: [90, 10, 134, 38], to: "records", label: "Records" }
      ])
    },
    "customer-docs": {
      file: "14-customer-documents", ref: [1600, 752], title: "Customer Documents", group: "Customers",
      spots: app(CUSTOMER_TABS.concat([
        { id: "invoices", r: [458, 226, 716, 489], to: "finish", label: "Invoices", tourOnly: true }
      ]))
    },
    "equipment": {
      file: "06-equipment", ref: [1600, 823], title: "Customer Equipment", group: "Customers",
      spots: app(CUSTOMER_TABS)
    },
    "call-history": {
      file: "11-call-history", ref: [1600, 823], title: "Call History", group: "Customers",
      spots: app(CUSTOMER_TABS)
    },
    "portal": {
      file: "15-customer-portal-home", ref: [1600, 752], title: "Customer Portal", group: "Customers",
      spots: []
    },
    "records": {
      file: "16-records", ref: [1600, 752], title: "Records", group: "Records",
      spots: app([
        { r: [476, 230, 712, 246], to: "work-order", label: "Work Orders" },
        { r: [476, 250, 712, 266], to: "equipment", label: "Equipment" },
        { r: [476, 269, 712, 285], to: "customer-docs", label: "Customers" },
        { r: [476, 308, 712, 324], to: "customer-docs", label: "Invoices" },
        { r: [476, 328, 712, 344], to: "certificates", label: "Certificates" },
        { r: [476, 367, 712, 383], to: "leads", label: "Leads" },
        { r: [476, 386, 712, 402], to: "pipeline", label: "Opportunities" },
        { r: [756, 289, 992, 305], to: "logistics", label: "Routes" },
        { r: [756, 308, 992, 324], to: "logistics", label: "Pickups" },
        { r: [756, 367, 992, 383], to: "store", label: "Store" },
        { r: [1036, 269, 1272, 285], to: "doc-templates", label: "Document Templates" },
        { r: [1036, 308, 1272, 324], to: "automation", label: "Workflow" }
      ])
    },
    "logistics": {
      file: "17-logistics", ref: [1600, 752], title: "Logistics", group: "Operations",
      spots: app()
    },
    "store": {
      file: "18-employee-store", ref: [1600, 752], title: "Employee Store", group: "Company",
      spots: app([], dockAt(709))
    },
    "doc-templates": {
      file: "19-document-templates", ref: [1600, 752], title: "Document Templates", group: "Records",
      spots: app([
        { r: [90, 706, 404, 730], to: "doc-creator", label: "Certificate of Calibration template" },
        { r: [1466, 76, 1564, 104], to: "doc-creator", label: "New Template" }
      ])
    },
    "doc-creator": {
      file: "12-document-creator", ref: [1600, 823], title: "Document Creator", group: "Records",
      spots: app([
        { r: [90, 10, 210, 38], to: "doc-templates", label: "Document Templates" }
      ], dockAt(781, 216))
    },
    "quality": {
      file: "20-quality", ref: [1600, 752], title: "Quality Management", group: "Quality",
      spots: app([
        { r: [330, 424, 398, 452], to: "certificates", label: "Review" },
        { r: [90, 10, 148, 38], to: "lab-floor", label: "Lab Floor" }
      ])
    },
    "automation": {
      file: "13-automation", ref: [1600, 823], title: "Automation", group: "Operations",
      spots: app([], dockAt(781, 216))
    },
    "pipeline": {
      file: "30-sales-pipeline", ref: [1600, 752], title: "Sales Pipeline", group: "Sales",
      spots: app([
        { r: [1486, 543, 1534, 572], to: "board", label: "Board" },
        { r: [1351, 156, 1529, 199], to: "leads", label: "Leads Past Next Action" }
      ])
    },
    "board": {
      file: "31-sales-board", ref: [1600, 752], title: "Sales Board", group: "Sales",
      spots: app([
        { r: [1446, 194, 1484, 224], to: "pipeline", label: "List" }
      ], dockAt(170))
    },
    "leads": {
      file: "32-leads", ref: [1600, 752], title: "Leads", group: "Sales",
      spots: app([
        { r: [90, 10, 126, 38], to: "pipeline", label: "Sales" }
      ])
    },
    "mail": {
      file: "mail", ref: [1600, 752], title: "Mail", group: "Communication",
      spots: SIDE.concat([
        { r: [1469, 69, 1569, 102], to: "mail-new", label: "Compose" },
        { r: [178, 508, 226, 530], to: "chat", label: "Chat" }
      ])
    },
    "mail-new": {
      file: "mail-new", ref: [1600, 752], title: "New Message", group: "Communication",
      spots: SIDE.concat([
        { r: [476, 441, 577, 474], to: "mail", label: "Send", toast: "Message sent" },
        { r: [639, 441, 706, 474], to: "mail", label: "Discard" }
      ])
    },
    "chat": {
      file: "chat", ref: [1600, 752], title: "Chat", group: "Communication",
      spots: SIDE.concat([
        { r: [516, 334, 634, 359], to: "work-order", label: "Open work order WO-2026-2821" },
        { r: [91, 508, 164, 530], to: "mail", label: "Mail" }
      ])
    }
  };

  // Guided tour: one calibration from the technician's day to the invoice.
  var TOUR = [
    { screen: "my-day", target: "resume", title: "Start the day on the job that matters",
      text: "My Day puts the job a technician is on front and center, with their commitments, first pass yield and hours beside it.",
      hint: "Resume the job", hintAt: "above" },
    { screen: "work-order", target: "queue", title: "Every unit, from receipt to shipment",
      text: "The work order tracks the promise date, billing and addresses, and follows each unit from receipt to the bench, certification and shipment.",
      hint: "Open the work queue" },
    { screen: "lab-floor", target: "certified", title: "The whole lab on one screen",
      text: "Lab Floor shows physical custody, what's coming in, what needs attention, order status and the load on every technician.",
      hint: "See certified work", hintAt: [1120, 469] },
    { screen: "certificates", target: "release", title: "Review, seal and release",
      text: "Certificates move through review, sealing and release, with first pass yield and QA rejections tracked company wide.",
      hint: "Release a certificate", hintAt: "above" },
    { screen: "cert", title: "A certificate that stands on its own",
      text: "Each certificate carries electronic signatures and a cryptographic seal. When data is ordered, it's appended with Lower Limit and Upper Limit on every measurement.",
      hint: "Continue to billing", next: "customer-docs" },
    { screen: "customer-docs", target: "invoices", title: "Billed from the same record",
      text: "The customer record keeps certificates, invoices and quotes together, so billing follows the work end to end.",
      hint: "Open invoices", hintAt: [587, 300] }
  ];

  window.MS_DEMO = { screens: SCREENS, tour: TOUR, start: "my-day" };
})();
