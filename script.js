/* KNOWN ISSUES:
 *
 * Line thickness = 1 'phases out of existence' at higher sides/iterations
 * Resource intensive options can cause the recursive string pattern to exceed allowed maximum length (at any of the three parts)
 */

// Leave these things alone (don't change)
const TOO_POWERFUL_ERROR = "Current settings are too powerful for your browser/computer!";
const MAX_FAST_RECURSIVE = // Runs out of memory at this point
  Math.pow(2, 23); // = (Number.MAX_SAFE_INTEGER+1)/(2^30) = (2^53)/(2^30)
const MAX_INSTANT_RECURSIVE = Math.pow(2, 18); // this is when the browser starts to slow down
const INTERVAL_SPEED = 4.1; // for slow recursion (browser limitations)
const TIME_PER_SIDE = 0.0289; // only to estimate time of loops
const TIME_SLOW_WAIT = 30000; // 30 seconds
const TIME_FAST_WAIT = 5000; // 5 seconds
const MIN_SIDES_POSSIBLE = 3;
const MIN_ITERATIONS_POSSIBLE = 0;
const IN_ANGLE_CHAR = "I";
const OUT_ANGLE_CHAR = "O";
const RECURSE_CHAR = "R";
var canvas = document.getElementById("shape-output");
var ctx = canvas.getContext("2d", { alpha: false });
var currentDraw = null;
let mustDrawSlow = false; // this will force rounding of coords too, besides draw speed
let renderFaster = false; // rounds coordinates (by choice of user)
let bgColor = "black";
let isDark = true;
let W = canvas.width;
let H = canvas.height;
let X_CENTER = W/2;
let Y_CENTER = H/2;
let MIN_SIZE = Math.min(W, H);
let currentShapeSides = MIN_SIDES_POSSIBLE;

// Gather elements
shapeSidesElement = document.getElementById("shapeSides");
iterationsElement = document.getElementById("iterations");
percentSizeElement = document.getElementById("percentSize");
sizeLabelElement = document.getElementById("sizeLabel");
percentBubbleElement = document.getElementById("percentBubble");
pColorElement = document.getElementById("pColor");
colorElement = document.getElementById("color");
lineOptionsElement = document.getElementById("lineOptions");
pLineThicknessElement = document.getElementById("pLineThickness");
lineThicknessElement = document.getElementById("lineThickness");
pColorfulSegmentsElement = document.getElementById("pColorfulSegments");
colorfulSegmentsElement = document.getElementById("colorfulSegments");
pShapeStyleElement = document.getElementById("pShapeStyle");
shapeStyleElement = document.getElementById("shapeStyle");
pRenderFasterElement = document.getElementById("pRenderFaster");
renderFasterElement = document.getElementById("renderFaster");
progressVerticesElement = document.getElementById("pVertices");
totalVerticesElement = document.getElementById("tVertices");
themerElement = document.getElementById("themer");

// general use functions

// in years, months, days, hours, minutes, seconds
function getHumanTime(ms) {
  // relies on Moment.js and the Moment-Precise-Range.js plug-in
  let TIME_WORDS = ["year", "month", "day", "hour", "minute", "second"];

  let future = moment().add(ms);
  let now = moment();
  let diff = moment.preciseDiff(now, future, true);

  let TIME_PARTS = new Array(6);
  let timeArray = [diff.years, diff.months, diff.days, diff.hours, diff.minutes, diff.seconds];
  timeArray.forEach(function(time, index) {
    if (time > 0) TIME_PARTS[index] = time + ' ' + TIME_WORDS[index] + (time > 1 ? 's' : '');
  });

  // need a sentence to send back
  let sentence = "";
  TIME_PARTS.forEach(function(timePart, index) {
    if (timePart) {
      if (index > 0 && sentence != "") sentence += ", ";
      sentence += timePart;
    }
  });
  sentence = sentence.replace(/,(?=[^,]*$)/, ", and");

  return sentence;
}
function getProgress(amount, total) {
  // returns string of percent to 2 decimals and the amount in square brackets
  let percent = (amount/total*100).toFixed(2);
  return percent + '%' + (amount != total ? (" [" + amount + ']') : '');
}
function getRndInteger(min, max) {
  return Math.floor(Math.random() * (max - min + 1) ) + min;
}

// color functions

function hexToHSL(H) {
  // Convert hex to RGB first
  let r = 0, g = 0, b = 0;
  if (H.length == 4) {
    r = "0x" + H[1] + H[1];
    g = "0x" + H[2] + H[2];
    b = "0x" + H[3] + H[3];
  } else if (H.length == 7) {
    r = "0x" + H[1] + H[2];
    g = "0x" + H[3] + H[4];
    b = "0x" + H[5] + H[6];
  }
  // Then to HSL
  r /= 255;
  g /= 255;
  b /= 255;
  let cmin = Math.min(r,g,b),
      cmax = Math.max(r,g,b),
      delta = cmax - cmin,
      h = 0,
      s = 0,
      l = 0;

  if (delta == 0)
    h = 0;
  else if (cmax == r)
    h = ((g - b) / delta) % 6;
  else if (cmax == g)
    h = (b - r) / delta + 2;
  else
    h = (r - g) / delta + 4;

  h = Math.round(h * 60);

  if (h < 0)
    h += 360;

  l = (cmax + cmin) / 2;
  s = delta == 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  s = +(s * 100).toFixed(1);
  l = +(l * 100).toFixed(1);

  return "hsl(" + h + "," + s + "%," + l + "%)";
}
function HSLToHex(h,s,l) {
  s /= 100;
  l /= 100;

  let c = (1 - Math.abs(2 * l - 1)) * s,
      x = c * (1 - Math.abs((h / 60) % 2 - 1)),
      m = l - c/2,
      r = 0,
      g = 0,
      b = 0;

  if (0 <= h && h < 60) {
    r = c; g = x; b = 0;
  } else if (60 <= h && h < 120) {
    r = x; g = c; b = 0;
  } else if (120 <= h && h < 180) {
    r = 0; g = c; b = x;
  } else if (180 <= h && h < 240) {
    r = 0; g = x; b = c;
  } else if (240 <= h && h < 300) {
    r = x; g = 0; b = c;
  } else if (300 <= h && h < 360) {
    r = c; g = 0; b = x;
  }
  // Having obtained RGB, convert channels to hex
  r = Math.round((r + m) * 255).toString(16);
  g = Math.round((g + m) * 255).toString(16);
  b = Math.round((b + m) * 255).toString(16);

  // Prepend 0s, if necessary
  if (r.length == 1)
    r = "0" + r;
  if (g.length == 1)
    g = "0" + g;
  if (b.length == 1)
    b = "0" + b;

  return "#" + r + g + b;
}
function invertColor(hex) {
  if (hex.indexOf('#') === 0) {
      hex = hex.slice(1);
  }
  // convert 3-digit hex to 6-digits.
  if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length !== 6) {
      throw new Error('Invalid HEX color.');
  }
  // invert color components
  let r = (255 - parseInt(hex.slice(0, 2), 16)).toString(16),
      g = (255 - parseInt(hex.slice(2, 4), 16)).toString(16),
      b = (255 - parseInt(hex.slice(4, 6), 16)).toString(16);
  // pad each with zeros and return
  return '#' + padZero(r) + padZero(g) + padZero(b);
}
function padZero(str, len) {
  len = len || 2;
  let zeros = new Array(len).join('0');
  return (zeros + str).slice(-len);
}

// returns the hue from an hsl(x,x,x) string
function getHSLHue(color) {
  return parseInt(color.substring(color.indexOf('(')+1,color.indexOf(',')));
}
// returns true if hue1 is too similar to hue2
function similarHues(hue1, hue2, difference) {
  const MIN_HUE = 0;
  const MAX_HUE = 360;
  
  // get the lower and upper limits of color difference
  let lowerHueLimit = hue2 - difference;
  let upperHueLimit = hue2 + difference;
  if (lowerHueLimit < MIN_HUE)
    lowerHueLimit = (lowerHueLimit+MAX_HUE)%MAX_HUE;
  if (upperHueLimit > MAX_HUE)
    upperHueLimit = (upperHueLimit)%MAX_HUE;

  return hue1 >= lowerHueLimit && hue1 <= upperHueLimit;
}
// returns a random hue
// * hue1
// * hue2
// Both parameters are optional, but when used makes sure the new hue is dissimilar to them.
function randomHue(hue1, hue2) {
  const MIN_HUE = 0;
  const MAX_HUE = 360;

  // NOTES!
  // * Can't be more than half of MAX_HUE
  // * Must be an integer
  const HUE_DIF = Math.round(MAX_HUE/24);

  // need a random hue to start with
  let newHue = getRndInteger(MIN_HUE, MAX_HUE);

  // calculate against hue1, and maybe hue2 (if exists)
  let hue = hue1 || hue2;
  if (hue) {
    // first check
    let newHueDifferent = false;
    if (hue1 && hue2) {
      newHueDifferent = !similarHues(newHue, hue1, HUE_DIF) && !similarHues(newHue, hue2, HUE_DIF);
    } else newHueDifferent = !similarHues(newHue, hue, HUE_DIF);

    // loop check, and change if needed
    while (!newHueDifferent) {
      newHue = getRndInteger(MIN_HUE, MAX_HUE);
      
      if (hue1 && hue2) {
        newHueDifferent = !similarHues(newHue, hue1, HUE_DIF) && !similarHues(newHue, hue2, HUE_DIF);
      } else newHueDifferent = !similarHues(newHue, hue, HUE_DIF);
    }
  }
  
  return newHue;
}
// returns a random color as an hsl(x,x,x) string
// * color1
// * color2
// Both parameters are optional, but when used makes sure the new color is dissimilar to them.
function randomColor(color1, color2) {
  let h = 0;
  if (color1 && color2) h = randomHue(getHSLHue(color1), getHSLHue(color2));
  else if (color1) h = randomHue(getHSLHue(color1));
  else if (color2) h = randomHue(getHSLHue(color2));
  else h = randomHue();
  return "hsl("+h+", 100%, 50%)";
}

// canvas functions

function X(delta) {
  delta = delta == null ? 0 : delta;
  return X_CENTER+delta;
}
function Y(delta) {
  delta = delta == null ? 0 : delta;
  // where positive delta goes up
  return Y_CENTER-delta;
}
// checks if coordnate is in bounds of the canvas
function inBounds(x, y, w, h) {
  return (x >= 0 && x <= w) || (y >= 0 && y <= h);
}
// for specific use in canvas for performance reasons
function bitRound(decimal) {
  return ~~ (decimal+0.5);
}
function ctxMoveTo(x, y) {
  if (mustDrawSlow || renderFaster) ctx.moveTo(bitRound(x), bitRound(y));
  else ctx.moveTo(x, y);
}
function ctxLineTo(x, y) {
  if (mustDrawSlow || renderFaster) ctx.lineTo(bitRound(x), bitRound(y));
  else ctx.lineTo(x, y);
}
function setRandomLineColorLoopPart(currentIndex, loopEnd, colorTracking) {
  if (currentIndex == 0) {
    colorTracking.FIRST_COLOR = randomColor();
    colorTracking.CURRENT_COLOR = colorTracking.FIRST_COLOR;
  } else if (currentIndex == loopEnd-1) {
    colorTracking.CURRENT_COLOR = randomColor(colorTracking.FIRST_COLOR, colorTracking.CURRENT_COLOR);
  } else {
    colorTracking.CURRENT_COLOR = randomColor(colorTracking.CURRENT_COLOR);
  }

  ctx.strokeStyle = colorTracking.CURRENT_COLOR;
}
function updateCoordsLoopPart(currentIndex, recursiveConstants, thetaObj, sideLength, angleIn, angleOut, coords) {
  coords.xP = coords.x;
  coords.yP = coords.y;

  // now create all the intricate recursive sides from angle pattern
  let currentAngleType = (recursiveConstants.finalAnglePattern)[currentIndex];

  // update the constantly changing theta
  switch(currentAngleType) {
    case IN_ANGLE_CHAR: thetaObj.theta += (currentIndex > 0 ? angleOut : angleIn); break;
    case OUT_ANGLE_CHAR: thetaObj.theta += (currentIndex > 0 ? angleIn : -angleIn); break;
  }

  coords.x += (sideLength * Math.cos(thetaObj.theta));
  coords.y -= (sideLength * Math.sin(thetaObj.theta));
}
function drawOutlineSegmentLoopPart(currentIndex, recursiveConstants, thetaObj, sideLength, angleIn, angleOut, coords) {
  ctx.beginPath();
  ctxMoveTo(coords.x, coords.y);
  updateCoordsLoopPart(currentIndex, recursiveConstants, thetaObj, sideLength, angleIn, angleOut, coords);
  
  // only draw parts in view
  if (inBounds(coords.xP, coords.yP, W, H) || inBounds(coords.x, coords.y, W, H)) {
    ctxLineTo(coords.x, coords.y);
    ctx.stroke();
  }
}
function drawOutlinePolygon(drawSlow, recursiveConstants, thetaObj, polygonConsts, coords, color, lineThickness, linesColorful) {
  // for performance reasons, so for loop doesn't needlessly need to point to memory
  const SIDES = recursiveConstants.recursiveSides;
  const NEW_SIDE_LENGTH = polygonConsts.sideLength;
  const ANGLE_IN = polygonConsts.angleIn;
  const ANGLE_OUT = polygonConsts.angleOut;

  // initialize
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = lineThickness;

  // create sides
  if (drawSlow || linesColorful) {
    // needed to make sure no same color is used between first, and last, and any side-by-side lines
    let colorTracking = {
      FIRST_COLOR: "",
      CURRENT_COLOR: ""
    };

    // create sides
    let i = 0;
    if (drawSlow) {
      currentDraw = setInterval(function() {
        if (i < SIDES) {
          if (linesColorful) setRandomLineColorLoopPart(i, SIDES, colorTracking);

          drawOutlineSegmentLoopPart(i, recursiveConstants, thetaObj, NEW_SIDE_LENGTH, ANGLE_IN, ANGLE_OUT, coords);

          // show progress
          progressVerticesElement.innerHTML = getProgress(i+1, SIDES);

          i++;
        } else clearInterval(currentDraw);
      }, INTERVAL_SPEED);
    } else {
      for (i; i < SIDES; i++) {
        if (linesColorful) setRandomLineColorLoopPart(i, SIDES, colorTracking);

        drawOutlineSegmentLoopPart(i, recursiveConstants, thetaObj, NEW_SIDE_LENGTH, ANGLE_IN, ANGLE_OUT, coords);

        // show progress
        progressVerticesElement.innerHTML = getProgress(i+1, SIDES);
      }
    }
  } else {
    for (let i = 0; i < SIDES; i++) {
      ctxMoveTo(coords.x, coords.y);
      updateCoordsLoopPart(i, recursiveConstants, thetaObj, NEW_SIDE_LENGTH, ANGLE_IN, ANGLE_OUT, coords);

      // only draw parts in view
      if (inBounds(coords.xP, coords.yP, W, H) || inBounds(coords.x, coords.y, W, H))
        ctxLineTo(coords.x, coords.y);

      // show progress
      progressVerticesElement.innerHTML = getProgress(i+1, SIDES);
    }
    ctx.stroke();
  }
}
function drawSolidPolygon(recursiveConstants, thetaObj, polygonConsts, coords, color) {
  // for performance reasons, so for loop doesn't needlessly need to point to memory
  const RECURSIVE_SIDES = recursiveConstants.recursiveSides;
  const NEW_SIDE_LENGTH = polygonConsts.sideLength;
  const ANGLE_IN = polygonConsts.angleIn;
  const ANGLE_OUT = polygonConsts.angleOut;

  // initialize
  ctx.fillStyle = color;
  ctx.beginPath();
  ctxMoveTo(coords.x, coords.y);

  // create sides
  for (let i = 0; i < RECURSIVE_SIDES; i++) {
    updateCoordsLoopPart(i, recursiveConstants, thetaObj, NEW_SIDE_LENGTH, ANGLE_IN, ANGLE_OUT, coords);

    // only draw parts in view
    if (inBounds(coords.xP, coords.yP, W, H) || inBounds(coords.x, coords.y, W, H))
      ctxLineTo(coords.x, coords.y);

    // show progress
    progressVerticesElement.innerHTML = getProgress(i+1, RECURSIVE_SIDES);
  }
  ctx.fill();
}
function createPolygon(drawSlow, maxSize, initialSides, solid, color, lineThickness, linesColorful, iterationLength) {
  const PI_OVER_SIDES = Math.PI/initialSides;
  const SIDE_LENGTH = maxSize * Math.sin(PI_OVER_SIDES);
  const NEW_SIDE_LENGTH = SIDE_LENGTH / Math.pow(3, iterationLength);
  const ANGLE_IN = ((initialSides - 2) * PI_OVER_SIDES);
  const ANGLE_OUT = ANGLE_IN + Math.PI;
  const IN_RADIUS = SIDE_LENGTH / (2 * Math.tan(PI_OVER_SIDES));
  const CIRCUM_RADIUS = SIDE_LENGTH / (2 * Math.sin(PI_OVER_SIDES));
  // turned into objects for ease of passing into other functions
  const POLYGON_CONSTANTS = {
    initSides: initialSides,
    sideLength: NEW_SIDE_LENGTH, // this will be the side length as calculated for snowflake
    angleIn: ANGLE_IN,
    angleOut: ANGLE_OUT
  };
  // turned into objects to allow pass by reference
  let coordinates = {
    xP: X(), // previous x
    yP: Y(), // previous y
    x: X(-SIDE_LENGTH/2),
    y: Y(-((initialSides%2 == 0) ? 2*IN_RADIUS : IN_RADIUS+CIRCUM_RADIUS)/((initialSides == MIN_SIDES_POSSIBLE) ? 3 : 2))
  };

  // koch based information
  let RECURSIVE_CONSTANTS = {
    finalAnglePattern: "",
    recursiveSides: 0
  };
  // first get the recursive pattern
  let recursivePattern = "";
  for (let s = 1; s <= initialSides; s++) {
    //let peekLength = recursivePattern.length + 2;
    //if (!Number.isSafeInteger(peekLength)) throw new Error(TOO_POWERFUL_ERROR);

    recursivePattern += RECURSE_CHAR;
    if (s == 1 || s == initialSides) recursivePattern += OUT_ANGLE_CHAR;
    else recursivePattern += IN_ANGLE_CHAR;
  }
  recursivePattern += RECURSE_CHAR;
  // now we need to get the repeated angles for one side
  //let recurWithRs = (recursivePattern.match(/R/g)||[]).length;
  //let recurNoRs = recursivePattern.length - recurWithRs;
  let recursedAngles = "";
  for (let p = 0; p < iterationLength; p++) {
    //let peekLength = recurNoRs + recurWithRs*recursedAngles.length;
    //if (!Number.isSafeInteger(peekLength)) throw new Error(TOO_POWERFUL_ERROR);

    recursedAngles = recursivePattern.replaceAll(RECURSE_CHAR, recursedAngles);
  }
  // now just need to have the new pattern repeat related to number of sides
  for (let f = 0; f < initialSides; f++) {
    //let peekLength = RECURSIVE_CONSTANTS.finalAnglePattern.length + //recursedAngles.length + 1;
    //if (!Number.isSafeInteger(peekLength)) throw new Error(TOO_POWERFUL_ERROR);

    RECURSIVE_CONSTANTS.finalAnglePattern += IN_ANGLE_CHAR + recursedAngles;
  }
  // Note: (RECURSIVE_CONSTANTS.finalAnglePattern).length is technically equal to the number of final sides the shape should have
  RECURSIVE_CONSTANTS.recursiveSides = RECURSIVE_CONSTANTS.finalAnglePattern.length;

  // update the progress elements
  progressVerticesElement.innerHTML = "0%";
  totalVerticesElement.innerHTML = RECURSIVE_CONSTANTS.recursiveSides;

  // stop previous slow drawing if one was ever started
  if (currentDraw) {
    clearInterval(currentDraw);
    currentDraw = null;
  }
  // clear any previous drawings
  ctx.fillStyle = bgColor;
  ctx.fillRect(0,0,W,H);
  ctx.beginPath();
  
  let thetaObj = {theta: 0};
  if (solid && !drawSlow) drawSolidPolygon(RECURSIVE_CONSTANTS, thetaObj, POLYGON_CONSTANTS, coordinates, color);
  else drawOutlinePolygon(drawSlow, RECURSIVE_CONSTANTS, thetaObj, POLYGON_CONSTANTS, coordinates, color, lineThickness, linesColorful);
}

function updatePolygon(previousSides) {
  // Initial conditions (initialized by webpage)
  let INITIAL_SIDES = shapeSidesElement.valueAsNumber;
  let ITERATIONS = iterationsElement.valueAsNumber;
  // get the number of koch sequence sides, for one original shape side
  let RECURSIVE_SIDES = INITIAL_SIDES*Math.pow(INITIAL_SIDES+1,ITERATIONS);
  let PERCENT_SIZE = percentSizeElement.valueAsNumber;
  let MAX_SIZE;
  if (previousSides && previousSides == INITIAL_SIDES) {
    MAX_SIZE = MIN_SIZE * PERCENT_SIZE/100;
  } else {
    let getShapeInView = 2/(INITIAL_SIDES-1);
    getShapeInView = getShapeInView >= 0.5 ? getShapeInView : 0.5;
    percentSizeElement.valueAsNumber = 100*getShapeInView;
    MAX_SIZE = MIN_SIZE * getShapeInView;
    setBubble(sizeLabelElement, percentSizeElement, percentBubbleElement);
  }
  let SHAPE_STYLE = shapeStyleElement.value;
  let SOLID = SHAPE_STYLE == "solid";
  let OUTLINE = SHAPE_STYLE == "outline";
  let LINE_THICKNESS = lineThicknessElement.value;
  let LINES_COLORFUL = !SOLID && colorfulSegmentsElement.checked;
  let COLOR = colorElement.value;

  // hide elements not applicable when certain choices are turned on
  if (SOLID) lineOptionsElement.style.display = "none";
  else {
    lineOptionsElement.style.display = "";
    MAX_SIZE -= 2*LINE_THICKNESS;
  }
  if (LINES_COLORFUL) pColorElement.style.display = "none";
  else pColorElement.style.display = "";

  try {
    // Make sure user inputs valid values
    if (INITIAL_SIDES < MIN_SIDES_POSSIBLE) throw new Error("Must have "+MIN_SIDES_POSSIBLE+" or more sides!");
    if (ITERATIONS < MIN_ITERATIONS_POSSIBLE) throw new Error("Must have "+MIN_ITERATIONS_POSSIBLE+" or more iterations!");
    if (INITIAL_SIDES != parseInt(INITIAL_SIDES)) throw new Error("Number of sides can't be a decimal!");
    if (ITERATIONS != parseInt(ITERATIONS)) throw new Error("Iterations can't be a decimal!");

    // figure out if we need to draw slower or spit out an error
    if (!Number.isSafeInteger(RECURSIVE_SIDES)) throw new Error(TOO_POWERFUL_ERROR);
    else if (RECURSIVE_SIDES > MAX_FAST_RECURSIVE || (RECURSIVE_SIDES * TIME_PER_SIDE) > TIME_SLOW_WAIT) {
      mustDrawSlow = true;
      renderFasterElement.setAttribute("disabled", "");
      pRenderFasterElement.setAttribute("disabled", "");
      pRenderFasterElement.title = "Automatically enabled at resource intensive settings";
      shapeStyleElement.setAttribute("disabled", "");
      pShapeStyleElement.setAttribute("disabled", "");pShapeStyleElement.title = "Automatically set to outline at resource intensive settings";
      let estimate = getHumanTime(RECURSIVE_SIDES * INTERVAL_SPEED);
      alert("Warning: Current settings require rendering at a slower speed and with no solid fill.\nEstimated time until it finishes rendering is: "+estimate+".");
    } else {
      mustDrawSlow = false;
      renderFasterElement.removeAttribute("disabled");
      pRenderFasterElement.removeAttribute("disabled");
      pRenderFasterElement.title = "Rounds points to integers making it less accurate";
      shapeStyleElement.removeAttribute("disabled");
      pShapeStyleElement.removeAttribute("disabled");pShapeStyleElement.title = "";
      let estimateMS = RECURSIVE_SIDES * TIME_PER_SIDE;
      if ((RECURSIVE_SIDES > MAX_INSTANT_RECURSIVE) && (estimateMS > TIME_FAST_WAIT)) {
        let estimate = getHumanTime(estimateMS);
        alert("Warning: Current settings may take a while to fully render.\nEstimated time until it finishes rendering is: "+estimate+".");
      }
    }

    createPolygon(mustDrawSlow, MAX_SIZE, INITIAL_SIDES, SOLID, COLOR, LINE_THICKNESS, LINES_COLORFUL, ITERATIONS);
  } catch(error) {
    console.log(error);
    let message = (error.name == "RangeError" ? TOO_POWERFUL_ERROR : error);
    alert(message);
  }
}
shapeSidesElement.onchange = function() {
  updatePolygon(currentShapeSides);
  currentShapeSides = shapeSidesElement.valueAsNumber;
};
iterationsElement.onchange = function() { updatePolygon(currentShapeSides) };
percentSizeElement.onchange = function() { updatePolygon(currentShapeSides) };
renderFasterElement.onchange = function() {
  renderFaster = renderFasterElement.checked;
  updatePolygon(currentShapeSides);
};
shapeStyleElement.onchange = function() { updatePolygon(currentShapeSides) };
colorElement.onchange = function() { updatePolygon(currentShapeSides) };
lineThicknessElement.onchange = function() { updatePolygon(currentShapeSides) };
colorfulSegmentsElement.onchange = function() { updatePolygon(currentShapeSides) };

// for floating bubble percent
function setBubble(label, range, bubble) {
  const han = 11.5; // the native handle size
  const wid = range.clientWidth; // width of the range element
  const val = range.value;
  const min = range.min ? range.min : 0;
  const max = range.max ? range.max : 100;
  const percent = (val-min)/(max-min);
  const newVal = Number(percent*100);
  bubble.innerHTML = val + '%';

  // get correct position for the bubble
  const before = label.clientWidth + parseInt(window.getComputedStyle(label).getPropertyValue("margin-left"), 10) + 2;

  // Sorta magic numbers based on size of the native UI thumb
  bubble.style.left = `calc(${before}px + ${wid*percent}px + (${han - newVal*0.16}px))`;
}
percentSizeElement.addEventListener("input", () => {
  setBubble(sizeLabelElement, percentSizeElement, percentBubbleElement);
});
setBubble(sizeLabelElement, percentSizeElement, percentBubbleElement);
percentSizeElement.addEventListener("touchstart", () => {
  percentBubbleElement.style.display = "";
});
percentSizeElement.addEventListener("touchend", () => {
  percentBubbleElement.style.display = "none";
});
percentSizeElement.onmouseenter = function () {
  percentBubbleElement.style.display = "";
};
percentSizeElement.onmouseleave = function () {
  percentBubbleElement.style.display = "none";
};

themerElement.onclick = function() {
  document.body.classList.toggle("dark");
  isDark = !isDark;
  if (isDark) bgColor = "black";
  else bgColor = "white";
  
  let oldColor = colorElement.value;
  let invertedColor = hexToHSL(invertColor(oldColor));
  let comma1 = invertedColor.indexOf(',');
  let comma2 = invertedColor.indexOf(',', comma1 + 1);
  let h = parseInt(invertedColor.substring(invertedColor.indexOf('(') + 1, comma1)),
      s = parseInt(invertedColor.substring(comma1 + 1, invertedColor.indexOf('%'))),
      l = parseInt(invertedColor.substring(comma2 + 1, invertedColor.indexOf('%', comma2)));
  // color just needs hue shift now
  h = (h >= 180) ? h-180 : h+180;
  let newColor = HSLToHex(h, s, l);

  colorElement.value = newColor;

  updatePolygon(currentShapeSides);
}

// draw initial shape
updatePolygon(currentShapeSides);