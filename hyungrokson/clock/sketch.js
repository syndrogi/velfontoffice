let elapsedTime;
let cycleTime;
let divergence;

let whole;
let d1;
let d2;
let d3;
let d4;
let d5;
let d6;

let field; //ㅊ
let status;

function setup() {
  createCanvas(600, 600).parent(document.getElementById("sketch"));
  textAlign(CENTER, CENTER);
  textFont("monospace");
}

function draw() {
  background(20);

  // time
  elapsedTime = millis();
  cycleTime = elapsedTime % 120000;

  divergence = floor(
    map(cycleTime, 0, 120000, 0, 1999999)
  );

  // split number
  whole = floor(divergence / 1000000);
  d1 = floor(divergence / 100000) % 10;
  d2 = floor(divergence / 10000) % 10;
  d3 = floor(divergence / 1000) % 10;
  d4 = floor(divergence / 100) % 10;
  d5 = floor(divergence / 10) % 10;
  d6 = divergence % 10;

  // worldline state
  if (divergence < 900000) {
    field = "ALPHA ATTRACTOR FIELD";
    status = "CONVERGENCE STABLE";
  } else if (divergence < 1000000) {
    field = "ALPHA ATTRACTOR FIELD";
    status = "BOUNDARY APPROACHING";
  } else if (divergence < 1100000) {
    field = "BETA ATTRACTOR FIELD";
    status = "WORLDLINE SHIFT";
  } else {
    field = "BETA ATTRACTOR FIELD";
    status = "CONVERGENCE STABLE";
  }

  // IBM-style body
  stroke(60);
  strokeWeight(4);
  fill(190, 185, 165);
  rect(45, 70, 510, 450, 18);

  // top panel
  fill(170, 165, 145);
  rect(65, 95, 470, 210, 8);

  // CRT screen
  fill(25);
  rect(85, 115, 190, 150, 8);

  fill(0, 18, 8);
  rect(98, 128, 164, 124, 3);

  // divergence screen
  fill(70, 255, 120);
  noStroke();
  textSize(10);
  text("DIVERGENCE VALUE", 180, 148);

  fill(255, 110, 40);
  textSize(27);
  text(
    whole + "." + d1 + d2 + d3 + d4 + d5 + d6,
    180,
    185
  );

  fill(80, 255, 130);
  textSize(9);
  text(field, 180, 218);

  if (status == "WORLDLINE SHIFT") {
    fill(255, 70, 50);
  } else if (status == "BOUNDARY APPROACHING") {
    fill(255, 190, 60);
  } else {
    fill(80, 255, 130);
  }

  text(status, 180, 238);

  // center controls
  stroke(80);
  fill(220, 215, 195);
  ellipse(315, 140, 28, 28);
  rect(345, 125, 35, 30, 3);

  fill(60);
  rect(305, 180, 40, 55, 4);

  fill(180, 30, 20);
  rect(310, 185, 30, 10);

  // tape drive
  fill(205, 200, 180);
  rect(395, 120, 120, 130, 5);

  fill(55);
  rect(410, 155, 90, 55, 4);

  fill(160);
  ellipse(435, 182, 30, 30);
  ellipse(475, 182, 30, 30);

  // keyboard base
  fill(150, 145, 130);
  rect(75, 325, 450, 145, 8);

  // keyboard rows
  fill(235);
  rect(95, 345, 40, 25, 3);
  rect(145, 345, 40, 25, 3);
  rect(195, 345, 40, 25, 3);
  rect(245, 345, 40, 25, 3);
  rect(295, 345, 40, 25, 3);

  rect(110, 380, 40, 25, 3);
  rect(160, 380, 40, 25, 3);
  rect(210, 380, 40, 25, 3);
  rect(260, 380, 40, 25, 3);

  // number pad
  fill(80);
  rect(390, 345, 35, 25, 3);
  rect(435, 345, 35, 25, 3);
  rect(480, 345, 35, 25, 3);

  rect(390, 380, 35, 25, 3);
  rect(435, 380, 35, 25, 3);
  rect(480, 380, 35, 25, 3);

  // bottom label
  noStroke();
  fill(80);
  textSize(11);
  text("IBM 5100-D / WORLDLINE TERMINAL", 300, 495);
}
