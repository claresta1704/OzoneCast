//Rumus: I = ((Ia - Ib) / (Xa - Xb)) * (Xx - Xb) + Ib

export function calculateISPU(o3) {
  if (o3 === null || o3 === undefined || isNaN(o3)) return 0;
  
  const Xx = parseFloat(o3);
  let Ia = 0, Ib = 0, Xa = 0, Xb = 0;

  if (Xx >= 0 && Xx <= 120) {
    Ib = 0; Ia = 50;
    Xb = 0; Xa = 120;
  } else if (Xx > 120 && Xx <= 235) {
    Ib = 51; Ia = 100;
    Xb = 120; Xa = 235;
  } else if (Xx > 235 && Xx <= 400) {
    Ib = 101; Ia = 200;
    Xb = 235; Xa = 400;
  } else if (Xx > 400 && Xx <= 800) {
    Ib = 201; Ia = 300;
    Xb = 400; Xa = 800;
  } else if (Xx > 800) {
    Ib = 301; Ia = 500;
    Xb = 800; Xa = 1000;
  }

  const I = ((Ia - Ib) / (Xa - Xb)) * (Xx - Xb) + Ib;
  return Math.round(I);
}

export function getISPUCategory(ispuVal) {
  const ispu = parseInt(ispuVal, 10);

  if (ispu <= 50) {
    return {
      status: "Good",
      radialColor: "rgba(60, 255, 0, 0.85)",
      colorHex: "#22C55E",
      preventive: "Safe to go outside",
      actions: ["It's good to do outdoor activities"]
    };
  } else if (ispu <= 100) {
    return {
      status: "Moderate",
      radialColor: "rgba(0, 150, 255, 0.75)",
      colorHex: "#3B82F6",
      preventive: "Be careful",
      actions: [
        "It's okay to do outdoor activities",
        "Reduce prolonged or strenuous physical activities (for sensitive groups)"
      ]
    };
  } else if (ispu <= 200) {
    return {
      status: "Unhealthy",
      radialColor: "rgba(255, 230, 0, 0.85)",
      colorHex: "#EAB308",
      preventive: "Limit prolonged outdoor activity",
      actions: [
        "Reduce prolonged physical activity outdoors",
        "Get plenty of rest and engage only in light activities (for sensitive groups)"
      ]
    };
  } else if (ispu <= 300) {
    return {
      status: "Very Unhealthy",
      radialColor: "rgba(255, 66, 66, 0.85)",
      colorHex: "#EF4444",
      preventive: "Consider doing indoor activity",
      actions: [
        "Avoid prolonged physical activity outdoors",
        "Avoid all outdoor activities (for sensitive groups)"
      ]
    };
  } else {
    return {
      status: "Hazardous",
      radialColor: "rgba(61, 30, 30, 0.85)",
      colorHex: "#000000",
      preventive: "Do not go outside",
      actions: [
        "Avoid all outdoor activities",
        "Stay indoors and engage in only light activities (for sensitive groups)"
      ]
    };
  }
}