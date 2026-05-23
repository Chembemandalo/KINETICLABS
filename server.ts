import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/personnel", (req, res) => {
    res.json({
      truckers: ["Daniel chembe"],
      operations: ["cosmas"],
      dispatch: ["Kamanga"],
      inspectors: ["Mr nyuni"],
      management: {
        assistantLogisticsManager: "Moses",
        fleetManager: "Mr Phiri",
        assistantOperationsManager: "Mr obert",
        operationsManager: "Mr peter",
        generalManager: "Rachiti",
        hrAssistant: "faith",
        hr: "Mr Malama"
      }
    });
  });

  // Persistent vehicles store in-memory so updates don't reset on refresh
  let vehiclesDb: any[] = [];
  let trackingLogs: any[] = [
    { id: 1, vehicleId: "H044", location: "Urea Plant", status: "Offloaded", comment: "OFFLOADED AT UREA PLANT", timestamp: new Date().toISOString(), driver: "Daniel chembe", expectedDate: "20/05/26 12:00", offloadLocation: "Urea Plant" },
    { id: 2, vehicleId: "H060", location: "Mazabuka", status: "Enroute to Mine", comment: "TRUCK CURRENTLY IN MAZABUKA", timestamp: new Date().toISOString(), driver: "Daniel chembe", expectedDate: "20/05/26 18:00", offloadLocation: "" },
    { id: 3, vehicleId: "H053", location: "Kafue Junction", status: "Enroute to Yard", comment: "TRUCK CURRENTLY IN KAFUE", timestamp: new Date().toISOString(), driver: "Daniel chembe", expectedDate: "20/05/26 14:00", offloadLocation: "" },
  ];

  app.get("/api/vehicles", (req, res) => {
    if (vehiclesDb.length === 0) {
      const statuses = ["Enroute to Mine", "Enroute to Yard", "Offloaded", "Workshop", "Breakdown"];
      const drivers = [
        { name: "Daniel chembe", nrc: "123456/78/9", phone: "+260 97 1234567" },
        { name: "Kamanga", nrc: "234567/89/1", phone: "+260 96 2345678" },
        { name: "suwelanji", nrc: "345678/90/2", phone: "+260 95 3456789" },
        { name: "Musa", nrc: "456789/01/3", phone: "+260 97 4567890" },
        { name: "Bruce", nrc: "567890/12/4", phone: "+260 96 5678901" }
      ];
      
      const commentsMap: Record<string, string[]> = {
        "Enroute to Yard": ["TRUCK CURRENTLY IN KAFUE", "TRUCK CURRENTLY IN MONZE", "MAZABUKA JUNCTION", "TRUCK CURRENTLY IN LUSAKA"],
        "Enroute to Mine": ["TRUCK CURRENTLY IN MAZABUKA", "TRUCK CURRENTLY IN NDEGEZA", "CHIKANKANTA BYPASS"],
        "Offloaded": ["OFFLOADED AT UREA PLANT", "OFFLOADED AT MARCOPOLO", "OFFLOADED AT MAZABUKA HUB"],
        "Workshop": ["SERVICE WAS DUE", "ENGINE NOISE UNDER INVESTIGATION", "TIRES & SPRING REPLACEMENT"],
        "Breakdown": ["WAITING ON SPARE PARTS", "CLUTCH PLATE FAILURE", "FAN BELT SNAPPED"]
      };

      const locationsMap: Record<string, string[]> = {
        "Enroute to Yard": ["Kafue Junction", "Monze", "Lusaka Bypass", "Mazabuka Junction"],
        "Enroute to Mine": ["Mazabuka", "Ndegeza", "Chikankanta", "Maamba Mine"],
        "Offloaded": ["Urea Plant", "Marcopolo", "Mazabuka Hub"],
        "Workshop": ["Central Workshop", "Workshop Lane 2"],
        "Breakdown": ["Bypass KM 45", "Kafue Hill"]
      };

      for (let i = 32; i <= 69; i++) {
          const id = `H${i.toString().padStart(3, '0')}`;
          const drv = drivers[Math.floor(Math.random() * drivers.length)];
          const status = statuses[Math.floor(Math.random() * statuses.length)];
          
          const possibleComm = commentsMap[status] || ["STABLE IN TRANSIT"];
          const comment = possibleComm[Math.floor(Math.random() * possibleComm.length)];

          const possibleLoc = locationsMap[status] || ["Transit"];
          const location = possibleLoc[Math.floor(Math.random() * possibleLoc.length)];

          const today = new Date();
          const expectedDaysOut = Math.floor(Math.random() * 5);
          const expDate = new Date(today);
          expDate.setDate(today.getDate() + expectedDaysOut);
          // format as "dd/mm/yy hh:MM"
          const pad = (n: number) => n.toString().padStart(2, '0');
          const expString = `${pad(expDate.getDate())}/${pad(expDate.getMonth() + 1)}/${expDate.getFullYear().toString().slice(-2)} ${pad(expDate.getHours())}:${pad(expDate.getMinutes())}`;

          vehiclesDb.push({
              id,
              status,
              driver: drv.name,
              driverDetails: {
                nrc: drv.nrc,
                phone: drv.phone
              },
              horse: `CAC${Math.floor(Math.random() * 900 + 100)}ZM`,
              trailer: `BCE${Math.floor(Math.random() * 9000 + 1000)}ZM`,
              tripsMade: Math.floor(Math.random() * 150) + 10,
              offloadsMaterials: Math.floor(Math.random() * 80) + 5,
              lastMaintenance: `2026-0${Math.floor(Math.random() * 5 + 1)}-1${Math.floor(Math.random() * 9)}`,
              expectedDate: expString,
              comment: comment,
              location: location,
              offloadLocation: status === 'Offloaded' ? ["Urea Plant", "Marcopolo", "Mazabuka Hub"][Math.floor(Math.random() * 3)] : '',
              telemetry: {
                  fuel: Math.floor(Math.random() * 100),
                  speed: Math.floor(Math.random() * 80) + 20,
                  mileage: Math.floor(Math.random() * 100000)
              }
          });
      }
    }
    res.json(vehiclesDb);
  });

  // Persistent Hourly Tracking Store matching the spreadsheet screenshot
  let hourlyTrackingDb: any[] = [];

  app.get("/api/hourly-tracking", (req, res) => {
    if (hourlyTrackingDb.length === 0) {
      const initialHourly = [
        { fleetNo: "32", driver: "JELLY MOFYA", hours: { "8:00": "YARD", "9:00": "CHIKWE", "10:00": "KAFUE", "11:00": "MWEMBA", "12:00": "LUSAKA", "13:00": "LUSAKA" }, remark: "ON ROUTE TO THE YARD" },
        { fleetNo: "33", driver: "MUKWEZA PHIRI", hours: { "8:00": "YARD", "9:00": "CHIKWE", "10:00": "KAFUE", "11:00": "MWEMBA", "12:00": "LUSAKA", "13:00": "ZAF" }, remark: "ON ROUTE TO THE YARD" },
        { fleetNo: "34", driver: "COSMAS MUCHINZI", hours: { "8:00": "YARD" }, remark: "IN TRANSIT" },
        { fleetNo: "35", driver: "DERICK M LUTANGU", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "36", driver: "GANIZANI TEMBO", hours: { "8:00": "YARD", "12:00": "ndegeza", "14:00": "MAZABUKA" }, remark: "ON ROUTE TO THE MINE" },
        { fleetNo: "37", driver: "EDGAR SINYINZA", hours: { "8:00": "YARD" }, remark: "STANDBY" },
        { fleetNo: "38", driver: "INNOCENT MAGODI", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "39", driver: "JOSEPH MOYO", hours: { "8:00": "YARD", "14:00": "YRAD" }, remark: "IN THE YARD WAITING FOR INSURANCE" },
        { fleetNo: "40", driver: "YOTHAM BANDA", hours: { "8:00": "YARD", "14:00": "WORKSHOP" }, remark: "TRUCK HAS PUMP AND NASAL PROBLEM" },
        { fleetNo: "43", driver: "ALI NJOVU CB", hours: { "8:00": "YARD" }, remark: "STANDBY" },
        { fleetNo: "44", driver: "EVANS NJOVU", hours: { "8:00": "YARD", "9:00": "KAFUE", "12:00": "mazabuka", "14:00": "CHILANGA", "15:00": "LUSAKA" }, remark: "TRUCK ON ROUTE TO THE MINE" },
        { fleetNo: "47", driver: "MOSES LUNGU", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "48", driver: "CHONGO CHANDA", hours: { "8:00": "YARD", "9:00": "Pempa" }, remark: "TRUCK ON ROUTE TO THE YARD" },
        { fleetNo: "50", driver: "CLIFFORD MUTAPA", hours: { "8:00": "YARD", "9:00": "choma" }, remark: "YARD" },
        { fleetNo: "51", driver: "JAMES MWELWA", hours: { "8:00": "YARD", "12:00": "ndegeza" }, remark: "ON ROUTE TO THE MINE" },
        { fleetNo: "52", driver: "MATHIAS MUMBA", hours: { "8:00": "YARD", "9:00": "YRAD", "10:00": "YRAD", "14:00": "YARD" }, remark: "WAITING FOR PAYMENT" },
        { fleetNo: "53", driver: "WILLIAM SHITIMA", hours: { "8:00": "YARD", "9:00": "NDEGENGA", "14:00": "MONZE", "15:00": "BAKOKA" }, remark: "TRUCK ON ROUTE TO THE MINE" },
        { fleetNo: "56", driver: "DERRICK CHALWE", hours: { "8:00": "YARD", "14:00": "PEMBA" }, remark: "YARD" },
        { fleetNo: "57", driver: "GIFT KIMBALA", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "58", driver: "PATRICK PHIRI", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "59", driver: "TAULANI MUNDIWA", hours: { "8:00": "YARD", "14:00": "WORKSHOP" }, remark: "TIRES REPLACEMENT" },
        { fleetNo: "60", driver: "RAPHAEL GOMA", hours: { "8:00": "YARD", "12:00": "mazabuka", "14:00": "YARD" }, remark: "WAITING FOR DEISEL" },
        { fleetNo: "61", driver: "MWAMBAZI ERICK", hours: { "8:00": "YARD" }, remark: "YARD" },
        { fleetNo: "62", driver: "OCTOVIOUS HIMAMBILE", hours: { "8:00": "YARD", "12:00": "mine" }, remark: "TRUCK ON ROUTE TO THE MINE" },
        { fleetNo: "63", driver: "BRIAN MOYO", hours: { "8:00": "YARD", "9:00": "CHILANGA", "14:00": "MAZABUKA" }, remark: "TRUCK ON ROUTE TO THE MINE" },
        { fleetNo: "64", driver: "LOSCAR SWANA", hours: { "8:00": "YARD", "14:00": "WORKSHOP", "15:00": "WORKSHOP" }, remark: "REPLACEMENT OF TIRES AND BEARING" },
        { fleetNo: "65", driver: "SHADRICK CHATOLA", hours: { "8:00": "YARD", "14:00": "WORKSHOP", "15:00": "WORKSHOP" }, remark: "TIRE REPLACEMENT" },
        { fleetNo: "66", driver: "STANLEY MVULA", hours: { "8:00": "YARD", "9:00": "lusaka", "10:00": "chilanga", "11:00": "kafue", "12:00": "monze", "14:00": "ON ROUTE TO THE MINE" }, remark: "ON ROUTE TO THE MINE" },
        { fleetNo: "67", driver: "ENOCK PHIRI", hours: { "8:00": "YARD" }, remark: "" }
      ];

      const trainerName = "DANIEL CHEMEBE MANDALO";
      const dateToday = "23/05/2026";

      for (let i = 32; i <= 69; i++) {
        const fno = i.toString().padStart(2, '0');
        const existing = initialHourly.find(x => x.fleetNo === i.toString());
        
        // Match the screenshot names exactly!
        let driverName = "";
        if (existing) {
          driverName = existing.driver;
        } else {
          const fleetMap: Record<string, string> = {
            "32": "JELLY MOFYA", "33": "MUKWEZA PHIRI", "34": "COSMAS MUCHINZI", "35": "DERICK M LUTANGU",
            "36": "GANIZANI TEMBO", "37": "EDGAR SINYINZA", "38": "INNOCENT MAGODI", "39": "JOSEPH MOYO",
            "40": "YOTHAM BANDA", "43": "ALI NJOVU CB", "44": "EVANS NJOVU", "47": "MOSES LUNGU",
            "48": "CHONGO CHANDA", "50": "CLIFFORD MUTAPA", "51": "JAMES MWELWA", "52": "MATHIAS MUMBA",
            "53": "WILLIAM SHITIMA", "56": "DERRICK CHALWE", "57": "GIFT KIMBALA", "58": "PATRICK PHIRI",
            "59": "TAULANI MUNDIWA", "60": "RAPHAEL GOMA", "61": "MWAMBAZI ERICK", "62": "OCTOVIOUS HIMAMBILE",
            "63": "BRIAN MOYO", "64": "LOSCAR SWANA", "65": "SHADRICK CHATOLA", "66": "STANLEY MVULA",
            "67": "ENOCK PHIRI"
          };
          driverName = fleetMap[i.toString()] || "DANIEL CHEMBE";
        }

        const hoursObj: Record<string, string> = {
          "8:00": "", "9:00": "", "10:00": "", "11:00": "", "12:00": "",
          "13:00": "", "14:00": "", "15:00": "", "16:00": "", "17:00": ""
        };

        if (existing && existing.hours) {
          Object.assign(hoursObj, existing.hours);
        }

        // When initializing, align driver's name in base vehiclesDb if loaded!
        const vId = `H${fno.padStart(3, '0')}`;
        const existingVeh = vehiclesDb.find(v => v.id === vId);
        if (existingVeh) {
          existingVeh.driver = driverName;
          if (existing?.remark) existingVeh.comment = existing.remark;
          const initialLoc = Object.values(hoursObj).filter(Boolean).pop();
          if (initialLoc) existingVeh.location = initialLoc;
        }

        const initialStatus = existingVeh?.status || "Enroute to Yard";
        const hourlyStatusesObj: Record<string, string> = {
          "8:00": initialStatus, "9:00": initialStatus, "10:00": initialStatus,
          "11:00": initialStatus, "12:00": initialStatus, "13:00": initialStatus,
          "14:00": initialStatus, "15:00": initialStatus, "16:00": initialStatus,
          "17:00": initialStatus
        };

        hourlyTrackingDb.push({
          date: dateToday,
          trainer: trainerName,
          fleetNo: fno,
          driver: driverName,
          hours: hoursObj,
          status: initialStatus,
          hourlyStatuses: hourlyStatusesObj,
          remark: existing?.remark || ""
        });
      }
    }
    res.json(hourlyTrackingDb);
  });

  app.post("/api/hourly-tracking/update", (req, res) => {
    const { fleetNo, hour, value, remark, status, trainer, date } = req.body;
    let row = hourlyTrackingDb.find(x => x.fleetNo === fleetNo);
    if (!row) {
      const initialStatus = "Enroute to Yard";
      // Find or create
      row = {
        date: date || "23/05/2026",
        trainer: trainer || "DANIEL CHEMEBE MANDALO",
        fleetNo,
        driver: "DANIEL CHEMBE",
        hours: {
          "8:00": "", "9:00": "", "10:00": "", "11:00": "", "12:00": "",
          "13:00": "", "14:00": "", "15:00": "", "16:00": "", "17:00": ""
        },
        status: initialStatus,
        hourlyStatuses: {
          "8:00": initialStatus, "9:00": initialStatus, "10:00": initialStatus,
          "11:00": initialStatus, "12:00": initialStatus, "13:00": initialStatus,
          "14:00": initialStatus, "15:00": initialStatus, "16:00": initialStatus,
          "17:00": initialStatus
        },
        remark: remark || ""
      };
      hourlyTrackingDb.push(row);
    }

    if (trainer !== undefined) row.trainer = trainer;
    if (date !== undefined) row.date = date;
    
    // If status is passed with hour, update hourly specific status, else update row general status
    if (hour && status !== undefined) {
      if (!row.hourlyStatuses) {
        row.hourlyStatuses = {};
      }
      row.hourlyStatuses[hour] = status;
      row.status = status;

      // Sync to vehiclesDb status
      const vId = `H${fleetNo.padStart(3, '0')}`;
      const vehicle = vehiclesDb.find(v => v.id === vId);
      if (vehicle) {
        vehicle.status = status;
      }
    } else if (status !== undefined) {
      row.status = status;
      // Sync to vehiclesDb status
      const vId = `H${fleetNo.padStart(3, '0')}`;
      const vehicle = vehiclesDb.find(v => v.id === vId);
      if (vehicle) {
        vehicle.status = status;
      }
    }

    if (hour && value !== undefined) {
      row.hours[hour] = value;

      // Sync to vehiclesDb current location
      const vId = `H${fleetNo.padStart(3, '0')}`;
      const vehicle = vehiclesDb.find(v => v.id === vId);
      if (vehicle) {
        vehicle.location = value;
      }
    }
    if (remark !== undefined) {
      row.remark = remark;
      // Sync to vehiclesDb comment
      const vId = `H${fleetNo.padStart(3, '0')}`;
      const vehicle = vehiclesDb.find(v => v.id === vId);
      if (vehicle) {
        vehicle.comment = remark;
      }
    }

    res.json({ success: true, row });
  });

  // Fetch tracking list
  app.get("/api/tracking", (req, res) => {
    res.json(trackingLogs);
  });

  // Update a single vehicle's values inline or from modal
  app.post("/api/vehicles/:id/update", (req, res) => {
    const { id } = req.params;
    const { status, driver, location, comment, expectedDate, offloadLocation } = req.body;
    
    const vehicle = vehiclesDb.find(v => v.id === id);
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    
    if (status !== undefined) vehicle.status = status;
    if (driver !== undefined) vehicle.driver = driver;
    if (location !== undefined) vehicle.location = location;
    if (comment !== undefined) vehicle.comment = comment;
    if (expectedDate !== undefined) vehicle.expectedDate = expectedDate;
    if (offloadLocation !== undefined) vehicle.offloadLocation = offloadLocation;

    // Auto-record tracking log
    const newEntry = {
      id: trackingLogs.length + 1,
      vehicleId: id,
      location: vehicle.location,
      status: vehicle.status,
      comment: vehicle.comment,
      driver: vehicle.driver,
      timestamp: new Date().toISOString()
    };
    trackingLogs.unshift(newEntry);

    res.json({ success: true, vehicle });
  });

  app.post("/api/tracking", (req, res) => {
    const { vehicleId, location, status, comment, driver, offloadLocation } = req.body;
    
    // Find and update in vehículos list
    const vehicle = vehiclesDb.find(v => v.id === vehicleId);
    if (vehicle) {
      if (status) vehicle.status = status;
      if (location) vehicle.location = location;
      if (comment) vehicle.comment = comment;
      if (driver) vehicle.driver = driver;
      if (offloadLocation !== undefined) vehicle.offloadLocation = offloadLocation;
    }

    const newEntry = {
      id: trackingLogs.length + 1,
      vehicleId,
      location: location || (vehicle ? vehicle.location : "N/A"),
      status: status || (vehicle ? vehicle.status : "N/A"),
      comment: comment || (vehicle ? vehicle.comment : "N/A"),
      driver: driver || (vehicle ? vehicle.driver : "N/A"),
      timestamp: new Date().toISOString()
    };
    trackingLogs.unshift(newEntry);
    res.status(201).json(newEntry);
  });

  app.get("/api/workshop", (req, res) => {
    res.json([
      {
        id: "W001",
        vehicleId: "H048",
        condition: "Critical",
        dateEntered: "2026-05-16",
        problem: "Service was due, engine noise",
        breakdownCount: 3,
        status: "In Workshop",
        timeToFix: null
      },
      {
        id: "W002",
        vehicleId: "H056",
        condition: "Major Breakdown",
        dateEntered: "2026-05-16",
        problem: "Truck has a problem with engine",
        breakdownCount: 5,
        status: "In Workshop",
        timeToFix: null
      },
      {
        id: "W003",
        vehicleId: "H051",
        condition: "Minor",
        dateEntered: "2026-05-16",
        problem: "Tires, broken springs",
        breakdownCount: 2,
        status: "In Workshop",
        timeToFix: null
      },
      {
        id: "W004",
        vehicleId: "H040",
        condition: "Critical",
        dateEntered: "2026-04-10",
        problem: "Clutch replacement",
        breakdownCount: 4,
        status: "Resolved",
        timeToFix: "4 days"
      },
      {
        id: "W005",
        vehicleId: "H037",
        condition: "Major Breakdown",
        dateEntered: "2026-03-22",
        problem: "Fan belt snapped on way to Lusaka",
        breakdownCount: 1,
        status: "Resolved",
        timeToFix: "12 hours"
      }
    ]);
  });

  app.get("/api/reports/summary", (req, res) => {
    // Aggregated mock data based on screenshot 1
    res.json({
      date: "18th May 2026",
      summary: [
        { status: "OFFLOADED TRUCKS", total: 9 },
        { status: "ENROUTE TO LUSAKA", total: 3 },
        { status: "ENROUTE TO THE MINE", total: 5 },
        { status: "BREAKDOWNS", total: 5 },
        { status: "WORKSHOP", total: 5 },
        { status: "IN THE YARD", total: 1 }
      ],
      details: {
        offloadings: [
          { fleetNo: "H44", status: "UREA PLANT" },
          { fleetNo: "H63", status: "MARCOPOLO" },
          { fleetNo: "H66", status: "UREA PLANT" },
          { fleetNo: "H47", status: "UREA PLANT" }
        ],
        enrouteMine: [
          { fleetNo: "H60", location: "MAZABUKA AT THE OFF LOADING POINT" },
          { fleetNo: "H43", location: "NDEGEZA" },
          { fleetNo: "H34", location: "MAZABUKA" },
          { fleetNo: "H59", location: "CHIKANKANTA" },
          { fleetNo: "H62", location: "MUKA" }
        ],
        enrouteLusaka: [
          { fleetNo: "H53", location: "MAZABUKA" },
          { fleetNo: "H36", location: "KAFUE" },
          { fleetNo: "H32", location: "MAZABUKA" },
          { fleetNo: "H33", location: "CHIKANKANTA" },
          { fleetNo: "H38", location: "MAZABUKA" }
        ],
        breakdowns: [
          { fleetNo: "H40", status: "WAITING ON SPARE PARTS" },
          { fleetNo: "H57", status: "TRUCK HAS A PROBLEM WITH A CLUTCH PLATE" },
          { fleetNo: "H37", status: "BREAKDOWN ON THE WAY TO LUSAKA FUN BELT" },
          { fleetNo: "H35", status: "BREAKDOWN ON THE WAY TO THE YARD" }
        ],
        workshop: [
          { fleetNo: "H48", status: "SERVICE WAS DUE" },
          { fleetNo: "H56", status: "TRUCK HAS A PROBLEM WITH ENGINE" },
          { fleetNo: "H51", status: "TIRES, BROKEN SPRINGS" }
        ]
      }
    });
  });

  app.get("/api/reports/daily", (req, res) => {
    // Detailed mock data based on screenshot 2
    res.json({
      date: "18th May 2026",
      officialHeader: "DANIEL CHEMBE - TRUCKING REPORT",
      sections: [
        {
          title: "ENROUTE TO THE YARD",
          count: 6,
          items: [
            { sn: 1, fleet: "H53", name: "WILLIAM SHITIMA", horse: "CAC215ZM", expectedDate: "18/05/30", comment: "TRUCK CURRENTY IN MAZABUKA" },
            { sn: 2, fleet: "H36", name: "GANIZANI TEMBO", horse: "BCE6169ZM", expectedDate: "18/05/29", comment: "TRUCK CURRENTY IN KAFUE" },
            { sn: 3, fleet: "H32", name: "JELLY MOFYA", horse: "CAC214ZM", expectedDate: "18/05/28", comment: "TRUCK IS CURRENTLY IN MAZABUKA" },
            { sn: 4, fleet: "H33", name: "MUKWEZA PHIRI", horse: "BBE3786ZM", expectedDate: "18/05/26", comment: "TRUCK IS CURRENTLY IN CHIKANKANTA" },
            { sn: 5, fleet: "H38", name: "INNOCENT MAGODI", horse: "BCE6172ZM", expectedDate: "18/05/27", comment: "TRUCK CURRENTY IN MAZABUKA" },
            { sn: 6, fleet: "H52", name: "MATHIAS MUMBA", horse: "CAC214ZM", expectedDate: "19/05/34", comment: "TRUCK CURRENTY IN MAAMBA" }
          ]
        },
        {
          title: "ENROUTE TO THE MINE",
          count: 9,
          items: [
            { sn: 1, fleet: "H60", name: "RAPHAEL GOMA", horse: "CAC209ZM", expectedDate: "19/05/32", comment: "TRUCK CURRENTY IN MAZABUKA AT THE OFF LOADING POINT" },
            { sn: 2, fleet: "H43", name: "LEON MAFUNGU", horse: "BCE6196ZM", expectedDate: "18/05/33", comment: "TRUCK CURRENTY IN NDEGEZA" },
            { sn: 3, fleet: "H34", name: "COSMAS MUCHINZI", horse: "BCE6192ZM", expectedDate: "19/05/34", comment: "TRUCK CURRENTY IN MAZABUKA" }
          ]
        },
        {
          title: "OFFLOADED TRUCKS",
          count: 5,
          items: [
            { sn: 1, fleet: "H66", name: "STANLEY MVULA", horse: "CAC218ZM", date: "18/05/34", comment: "OFFLOADED AT THE UREA PLANT" },
            { sn: 2, fleet: "H63", name: "BRIAN MOYO", horse: "CAC264ZM", date: "18/05/35", comment: "OFFLOADED AT MARCOPOLO" }
          ]
        }
      ]
    });
  });

  app.get("/api/dashboard", (req, res) => {
    res.json({
      deliveredToday: 543,
      inTransitToday: 301,
      onTimeRate: 87,
      vehiclesInTransitCount: 78,
      ordersTotal: 6489,
      shipments: [
        { id: "#5419", status: "Delivered", lng: 30, lat: 50, driver: "Daniel chembe" },
        { id: "#4860", status: "Loading", lng: 60, lat: 40, driver: "Issac Tembo" },
        { id: "#5416", status: "Delivered", lng: 75, lat: 60, driver: "Martha" },
        { id: "#5421", status: "Delivered", lng: 85, lat: 70, driver: "beauty" },
        { id: "#4869", status: "Cancelled", lng: 30, lat: 30, driver: "Bruce" },
        { id: "#4869", status: "In Transit", lng: 45, lat: 35, driver: "Musa" },
        { id: "#4870", status: "In Transit", lng: 35, lat: 60, driver: "Daniel chembe" },
        { id: "#4821", status: "In Transit", lng: 70, lat: 55, driver: "Issac Tembo" },
        { id: "#4860", status: "Delayed", lng: 40, lat: 75, driver: "Martha" },
        { id: "#5411", status: "Delivered", lng: 60, lat: 85, driver: "beauty" }
      ],
      orders: [
        {
          id: "#783456901",
          status: "In Transit",
          route: [
            "Kolejowa 7, 01-217 Warszawa, Poland",
            "Grunwaldzka 415, 80-309 Gdańsk, Poland"
          ],
          estDelivery: "24 Nov, 2025",
          totalWeight: "256kg",
          driver: "Daniel chembe"
        },
        {
          id: "#848113648",
          status: "Delayed",
          route: [
            "Energetyków 3, 70-656 Szczecin, Poland",
            "Malczewskiego 7/9, 20-209 Lublin, Poland"
          ],
          estDelivery: "31 Sep, 2025",
          totalWeight: "443kg",
          driver: "Issac Tembo"
        }
      ],
      shipmentsVolumeData: [
        { month: "Feb", shipments: 2000, avgTime: 8 },
        { month: "Mar", shipments: 2500, avgTime: 8 },
        { month: "Apr", shipments: 2200, avgTime: 8.5 },
        { month: "May", shipments: 3400, avgTime: 9 },
        { month: "Jun", shipments: 4000, avgTime: 8.5 },
        { month: "Jul", shipments: 4300, avgTime: 8 },
        { month: "Aug", shipments: 4634, avgTime: 8.5 },
        { month: "Sep", shipments: 3900, avgTime: 9 },
        { month: "Oct", shipments: 4500, avgTime: 8.5 },
        { month: "Nov", shipments: 3800, avgTime: 8 }
      ]
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
