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

  app.get("/api/vehicles", (req, res) => {
    const statuses = ["Delivered", "Loading", "In Transit", "Cancelled", "Delayed", "Workshop", "Standby", "Enroute to the yard", "Offloaded", "Breakdown"];
    const drivers = ["Daniel chembe", "Kamanga", "suwelanji", "Musa", "Bruce"];
    
    // Generate Daniel's fleet specifically: H032 to H069
    const vehicles: any[] = [];
    for (let i = 32; i <= 69; i++) {
        const id = `H${i.toString().padStart(3, '0')}`;
        vehicles.push({
            id,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            driver: drivers[Math.floor(Math.random() * drivers.length)],
            horse: `CAC${Math.floor(Math.random() * 900 + 100)}ZM`,
            lastMaintenance: `2026-0${Math.floor(Math.random() * 5 + 1)}-1${Math.floor(Math.random() * 9)}`,
            telemetry: {
                fuel: Math.floor(Math.random() * 100),
                speed: Math.floor(Math.random() * 80) + 20,
                mileage: Math.floor(Math.random() * 100000)
            }
        });
    }
    
    res.json(vehicles);
  });

  // Tracking State (In-memory for mock)
  let trackingLogs: any[] = [
    { id: 1, vehicleId: "H044", location: "UREA PLANT", status: "Offloaded", comment: "Offloaded successfully", timestamp: new Date().toISOString(), driver: "Daniel chembe" },
    { id: 2, vehicleId: "H060", location: "MAZABUKA AT THE OFF LOADING POINT", status: "Enroute to the mine", comment: "TRUCK CURRENTLY IN MAZABUKA", timestamp: new Date().toISOString(), driver: "Daniel chembe" },
    { id: 3, vehicleId: "H053", location: "MAZABUKA", status: "Enroute to the yard", comment: "TRUCK CURRENTY IN MAZABUKA", timestamp: new Date().toISOString(), driver: "Daniel chembe" },
  ];

  app.get("/api/tracking", (req, res) => {
    res.json(trackingLogs);
  });

  app.post("/api/tracking", (req, res) => {
    const { vehicleId, location, status, comment, driver } = req.body;
    const newEntry = {
      id: trackingLogs.length + 1,
      vehicleId,
      location,
      status,
      comment,
      driver,
      timestamp: new Date().toISOString()
    };
    trackingLogs.unshift(newEntry);
    res.status(201).json(newEntry);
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
