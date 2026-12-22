// traffic jam website
// script.js FINAL (the real one, not script2.js)

console.log("script loaded");
console.log('hi');

// TODO clean this up later

var road=420;
var carLength=4.5
var step=0.05;
var colors = ['#ff6b5e', '#ffb21f', '#2ec4b6', '#3a86ff', '#ff8fb1', '#8bd450', '#ffd23f', '#4ecdc4', '#f4845f', '#5aa9e6'];
var test = 123;
var speed2 = 0; // not used anymore i think
var boxes=[];
var LastTime = performance.now();

// var road = 300;  // too small, cars were on top of each other
// var step = 0.1;


// ------------ car math ------------

// says how much gas or brake. plus = gas, minus = brake
// got the formula from the intelligent driver model
function getAccel(gap, speed, closing, follow) {
  var x = speed * follow + (speed * closing) / (2 * Math.sqrt(1.5 * 2))
  if (x < 0) {
    x = 0;
  }
  var want = 2 + x;
  var gap2 = gap
  if (gap2 < 0.1) {
    gap2 = 0.1; // or it divides by 0
  }
var a = 1 - Math.pow(speed / 15, 4);
   var b = Math.pow(want / gap2, 2);
  var answer = 1.5 * (a - b);
  // console.log(answer);
  return answer;
}

function getGap(back, front) {
  var d = ((front - back) % 420 + 420) % 420;
  return d - 4.5;
}

// guesses the speed 40 times until its close enough
function getStartSpeed(gap, follow) {
    var low=0;
    var high = 15
    for (var i=0; i<40; i++) {
        var mid=(low + high) / 2;
        if (getAccel(gap, mid, 0, follow) > 0) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return low;
}

function getAverage(sim) {
    var total = 0; // total is 0
    for (var i=0; i<sim.cars.length; i++) {
        total = total + sim.cars[i].speed;
    }
     return total / sim.cars.length; // returns the average
}

function get_stopped(sim) {
  var count = 0;
  for (var i = 0; i < sim.cars.length; i++) {
    if (sim.cars[i].speed < 1) {
      count = count + 1; // adds 1 to count
    }
  }
  return count;
}

function getSlowest(sim) {
  var slowest = 999999;
  for (var i = 0; i < sim.cars.length; i++) {
    if (sim.cars[i].speed < slowest) {
      slowest = sim.cars[i].speed;
    }
  }
  return slowest
}


// ------------ the simulation ------------

function makeSim(reaction, follow, wobble) {
var sim={};
  sim.howMany = 22;
  sim.reaction = reaction;
  sim.follow = follow;
  sim.wobble = wobble;
  sim.brakePower = 4;
     sim.purple = 0;
  resetSim(sim);
     return sim;
}

function resetSim(sim) {
  sim.time = 0; // set time to 0
   sim.cars = []
  var space = 420 / sim.howMany;
  var s = getStartSpeed(space - 4.5, sim.follow);
  for (var i = 0; i < sim.howMany; i++) {
    var car = {};
    car.pos = i * space
    car.speed = s
    car.accel = 0;
    car.color = colors[i % 10];
    car.brakeTime = 0;
    car.brakeHard = 0;
    car.isPurple = false;
     car.cruise = s;
    car.ring = 0;
    sim.cars.push(car);
  }

  // old positions, so drivers can react late
  sim.oldPos = [];
  sim.oldSpeed = [];
  for (var j = 0; j < 64; j++) {
  saveOld(sim);
  }

  sim.nextWobble = 2 + Math.random() * 2;
  setPurple(sim, sim.purple);
}

function saveOld(sim) {
  var p = [];
  var s = [];
 for (var i=0; i<sim.cars.length; i++) {
    p.push(sim.cars[i].pos);
    s.push(sim.cars[i].speed);
  }
  sim.oldPos.push(p);
   sim.oldSpeed.push(s);
  if (sim.oldPos.length>64) {
    sim.oldPos.shift();
    sim.oldSpeed.shift()
  }
}

// purple cars = smooth drivers
function setPurple(sim, count) {
  sim.purple = count
  var avg=getAverage(sim);
  for (var i = 0; i < sim.cars.length; i++) {
    var yes=false;
    for (var k = 0; k < count; k++) {
      if (Math.floor((k * sim.howMany) / count) == i) {
        yes = true;
      }
    }
    if (yes == true && sim.cars[i].isPurple == false) {
      sim.cars[i].cruise = avg;
    }

    sim.cars[i].isPurple = yes;
  }
}

function brake(sim, i) {
  sim.cars[i].brakeTime=1;
  sim.cars[i].brakeHard = sim.brakePower
  sim.cars[i].ring = 1;
}

function brake_random(sim) {
  var r=Math.floor(Math.random()*sim.howMany)
  // console.log("braking car", r);
brake(sim, r);
}

// moves everything 0.05 seconds
function moveCars(sim) {
  var n = sim.howMany;
  var late = Math.round(sim.reaction / 0.05);
  if (late<1) {
    late = 1;
  }
  if (late > 64) {
    late = 64;
  }
  var oldP = sim.oldPos[64 - late]
  var oldS = sim.oldSpeed[64 - late]

  for (var i=0; i<n; i++) {
    var car = sim.cars[i]
    // next is i plus 1
    var next = i + 1;
    if (next == n) {
      next = 0; // last car follows the first one
    }
    var front = sim.cars[next];
    var acc = 0;

    if (car.brakeTime > 0) {
         acc = -car.brakeHard;
      car.brakeTime = car.brakeTime - 0.05;
    } else {
      if (car.isPurple == true) {
        car.cruise = car.cruise + (front.speed - car.cruise) * (0.05 / 15);
        var relax = (car.cruise - car.speed) / 2;
        if (relax > 1) {
          relax = 1;
        }
        if (relax<-1) {
          relax = -1;
        }
        var safe = getAccel(getGap(car.pos, front.pos), car.speed, car.speed - front.speed, 0.8)
        if (relax < safe) {
          acc = relax;
        } else {
             acc=safe;
        }
      } else {
        acc = getAccel(getGap(oldP[i], oldP[next]), oldS[i], oldS[i] - oldS[next], sim.follow);
      }
    }

    if (acc<-9) {
      acc = -9;
    }
    car.accel = acc;

    if (car.ring>0) {
      car.ring = car.ring - 0.05 / 1.2;
      if (car.ring < 0) {
       car.ring = 0;
      }
    }

  }

  for (var i = 0; i < n; i++) {
    var car = sim.cars[i];
    car.speed = car.speed + car.accel * 0.05;
    if (car.speed < 0) {
      car.speed = 0;
    }
    car.pos=(car.pos + car.speed*0.05) % 420
  }

  // stop cars going inside each other
  for (var i = 0; i < n; i++) {
    var car=sim.cars[i];
    var next = i + 1;
    if (next == n) {
      next = 0
    }
    var front = sim.cars[next];
       var g = getGap(car.pos, front.pos);
    if (g < 0.5) {
     car.pos = (car.pos - (0.5 - g) + 420) % 420;
      if (front.speed < car.speed) {
        car.speed = front.speed;
      }

    }
  }

  // random car slows down a bit
  if (sim.wobble == true) {
    if (sim.time >= sim.nextWobble) {
      var c = sim.cars[Math.floor(Math.random() * n)];
      if (c.isPurple == false) {
        if (c.speed > 2) {
          c.brakeTime = 0.6;
          c.brakeHard = 1.5
        }
      }
      sim.nextWobble = sim.time + 3 + Math.random() * 5;
    }
  }

  saveOld(sim);
  sim.time = sim.time + 0.05;
}


// ------------ drawing ------------

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function resizeRoad(box) {
  var w=box.canvas.getBoundingClientRect().width;
  if (w == 0) {
    w = 300
  }

  var d = window.devicePixelRatio || 1
  box.d = d;
  box.size=w
  box.canvas.width = Math.round(w * d);
  box.canvas.height = Math.round(w * d);
  drawRoad(box);
}

function draw_tree(ctx, s, tx, ty, big) {
  var x = tx * s;
  var y = ty * s;
  var r = s * 0.035 * big
  ctx.fillStyle = "rgba(40, 80, 40, 0.12)"
  circle(ctx, x + r * 0.25, y + r * 0.3, r);
  ctx.fill();
  ctx.fillStyle = '#8cc47a'
  circle(ctx, x, y, r);
  ctx.fill();
  ctx.fillStyle = "#a6d695"
  circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.5);
  ctx.fill();
}

// this function draws the road
function drawRoad(box) {
var ctx = box.ctx;
  var s = box.size;
  var c = s / 2;
  var R = s * 0.4;
  var W = s * 0.06
  if (W < 16) {
     W = 16;
  }

  ctx.setTransform(box.d, 0, 0, box.d, 0, 0);
  ctx.clearRect(0, 0, s, s);

  // trees
  draw_tree(ctx, s, 0.08, 0.09, 1);
  draw_tree(ctx, s, 0.17, 0.05, 0.7);
  draw_tree(ctx, s, 0.92, 0.1, 0.9);
   draw_tree(ctx, s, 0.07, 0.9, 0.85);
  draw_tree(ctx, s, 0.92, 0.91, 1.1);
  draw_tree(ctx, s, 0.84, 0.96, 0.6);
  // draw_tree(ctx, s, 0.5, 0.5, 3); // giant tree lol

  // road
  ctx.lineWidth = W;
  ctx.strokeStyle = "#3d4456";
  circle(ctx, c, c, R);
  ctx.stroke();

  // white lines
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  circle(ctx, c, c, R - W / 2 + 3);
  ctx.stroke();
  circle(ctx, c, c, R + W / 2 - 3);
  ctx.stroke();

  // arrows
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
ctx.lineCap = 'round';
  for (var k = 0; k < 8; k++) {
    var a = (k / 8) * Math.PI * 2 + 0.2;
    ctx.save();
    ctx.translate(c + R*Math.cos(a), c + R*Math.sin(a));
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath()
    ctx.moveTo(-3, -W * 0.22);
  ctx.lineTo(3, 0);
    ctx.lineTo(-3, W*0.22);
    ctx.stroke();
    ctx.restore();
  }

  // red part
  ctx.lineCap = 'round';
  ctx.lineWidth = W * 1.25;
  for (var i = 0; i < box.sim.cars.length; i++) {
    var car=box.sim.cars[i];
    var slow = (4 - car.speed) / 4;
    if (slow > 0) {
      var a = (car.pos / 420) * Math.PI * 2 - Math.PI / 2;
       ctx.strokeStyle = "rgba(255, 79, 69, " + 0.28 * slow + ")";
      ctx.beginPath();
      ctx.arc(c, c, R, a - 0.05, a + 0.05);
      ctx.stroke();
    }
  }

  // cars
  var len = 4.5 * ((Math.PI * 2 * R) / 420) * 1.35;
if (len < 11) {
    len = 11;
  }
  var wid=len*0.52;
  if (wid < 7) {
    wid = 7
  }
  for (var i = 0; i < box.sim.cars.length; i++) {
    var car = box.sim.cars[i];
    var a = (car.pos / 420) * Math.PI * 2 - Math.PI / 2
    drawCar(ctx, car, c + R*Math.cos(a), c + R*Math.sin(a), a + Math.PI / 2, len, wid);
  }
  ctx.lineCap = "butt";
}

/* old car, was just a rectangle
function drawCarOld(ctx, x, y) {
  ctx.fillStyle = "red";
  ctx.fillRect(x, y, 20, 10);
}
*/

function drawCar(ctx, car, x, y, turn, len, wid) {
  ctx.save();
 ctx.translate(x, y);
  ctx.rotate(turn);

  // ring when you tap it
  if (car.ring > 0) {
    ctx.strokeStyle = "rgba(255, 79, 69, " + car.ring + ")";
    ctx.lineWidth = 2.5;
    circle(ctx, 0, 0, len * (0.9 + (1 - car.ring) * 1.6));
    ctx.stroke();
  }

  if (car.isPurple == true) {
    ctx.fillStyle = "rgba(123, 92, 255, 0.3)";
    circle(ctx, 0, 0, len);
    ctx.fill();
  }

  var braking = false;
  if (car.accel < -0.8) {
    braking = true;
  }
  if (car.speed < 0.3) {
    braking = true;
  }

  if (braking == true) {
    ctx.fillStyle = 'rgba(255, 50, 40, 0.35)';
    circle(ctx, -len / 2, 0, wid * 0.9);
    ctx.fill()
  }


  // body
 if (car.isPurple == true) {
    ctx.fillStyle = "#7b5cff";
  } else {
    ctx.fillStyle = car.color;
  }
  roundRect2(ctx, -len / 2, -wid / 2, len, wid, wid * 0.32)
  ctx.fill();

  // window
  ctx.fillStyle = "rgba(25, 32, 50, 0.6)";
  roundRect2(ctx, len * 0.08, -wid * 0.34, len * 0.2, wid * 0.68, 1.5);
 ctx.fill();

  if (car.isPurple == true) {
    ctx.fillStyle = "rgba(255,255,255,0.85)"
    ctx.fillRect(-len * 0.38, -wid * 0.1, len * 0.42, wid * 0.2);
  }

  // back lights
  if (braking == true) {
     ctx.fillStyle = '#ff2d20';
  } else {
    ctx.fillStyle = "#7a1f1f";
  }
  ctx.fillRect(-len / 2, -wid * 0.42, 1.8, wid * 0.24);
  ctx.fillRect(-len / 2, wid*0.18, 1.8, wid*0.24);

  ctx.restore();
}

function roundRect2(ctx, x, y, w, h, r) {
    if (r>w / 2) {
        r = w / 2;
    }

    if (r > h / 2) {
        r = h / 2;
    }
    ctx.beginPath();
  ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}


// ------------ the strip under the road ------------

function resizeStrip(box) {
  var rect = box.strip.getBoundingClientRect();
  var d=window.devicePixelRatio || 1;
  box.strip.width = Math.round((rect.width || 300) * d)
  box.strip.height = Math.round((rect.height || 150) * d);
  box.rowSize=Math.round(1.5*d);
  if (box.rowSize < 1) {
    box.rowSize = 1;
  }
  box.dotSize = Math.round(3 * d);
  if (box.dotSize < 2) {
    box.dotSize = 2;
  }
  ClearStrip(box)
}

function ClearStrip(box) {
     box.stripCtx.fillStyle = "#1f2433";
  box.stripCtx.fillRect(0, 0, box.strip.width, box.strip.height);
}

function drawStrip(box) {
    box.stripTime = box.stripTime + 0.05;
    if (box.stripTime<0.25) {
        return;
  }
    box.stripTime = 0;
    var w=box.strip.width;
    var h = box.strip.height;
  // move the picture up then draw the new row at the bottom
    box.stripCtx.drawImage(box.strip, 0, -box.rowSize);
  box.stripCtx.fillStyle = "#1f2433";
    box.stripCtx.fillRect(0, h - box.rowSize, w, box.rowSize);
    for (var i = 0; i < box.sim.cars.length; i++) {
        var car = box.sim.cars[i];
        if (car.isPurple == true) {
            box.stripCtx.fillStyle = "#7b5cff";
        } else {
      // red = slow, green = fast
            var t=car.speed / 11
            if (t > 1) {
                t = 1;
            }
            var hue = 0;
            if (t < 0.5) {
                hue = 2 + 43 * (t / 0.5);
            } else {
                hue = 45 + 100 * ((t - 0.5) / 0.5);
           }
            box.stripCtx.fillStyle = "hsl(" + hue + ", 90%, 58%)";
        }
        box.stripCtx.fillRect((car.pos / 420) * w - box.dotSize / 2, h - box.rowSize, box.dotSize, box.rowSize)
    }

}


// ------------ boxes (road + buttons) ------------

function makeBox(id, sim, canTap) {
  var box = {};
  box.id = id;
  box.sim = sim;
  box.playSpeed = 1.5;
  box.visible = false
  box.extraTime=0;
  box.textTime = 0;
  box.stripTime = 0;
  box.showSpeed = getAverage(sim);
  box.strip = null;

  var fig = document.getElementById(id);
  var cls = 'road-wrap';
  if (canTap==false) {
    cls = "road-wrap no-tap";
  }
  fig.querySelector(".road-slot").innerHTML =
    '<div class="' + cls + '">' +
    '<canvas role="img" aria-label="A circular one-lane road with cars driving clockwise. Red glow marks slow traffic."></canvas>' +
     '<div class="road-center">' +
    '<div class="speed-num">--</div>' +
    '<div class="speed-unit">mph average</div>' +
    '<div class="status-pill">Flowing smoothly</div>' +
    '<div class="center-extra"></div>' +
    '</div>' +
    '</div>';
  box.canvas = fig.querySelector("canvas");
   box.ctx = box.canvas.getContext("2d");
box.speedText = fig.querySelector(".speed-num")
  box.pill = fig.querySelector('.status-pill');
 box.extra = fig.querySelector(".center-extra")
  resizeRoad(box);
  new ResizeObserver(function () {
    resizeRoad(box);
  }).observe(box.canvas);

  // only some of them have the strip
  var slot = fig.querySelector('.wave-slot')
  if (slot != null) {
    slot.innerHTML =
      '<div class="wave-box">' +
      '<canvas aria-label="Jam strip: each row is a moment in time, dots are cars colored by speed"></canvas>' +
      '<div class="wave-labels"><span>↑ older</span><span>position on the loop →</span><span>newest ↓</span></div>' +
      '</div>';
    box.strip = slot.querySelector('canvas')
    box.stripCtx = box.strip.getContext('2d');
    resizeStrip(box);
    new ResizeObserver(function () {
     resizeStrip(box)
    }).observe(box.strip);
  }

  if (canTap == true) {
    box.canvas.addEventListener('click', function (e) {
      tapRoad(box, e);
    });
     }

  // buttons
  var resetBtn = fig.querySelector('[data-action="reset"]');
  if (resetBtn != null) {
    resetBtn.addEventListener('click', function () {
      resetBox(box);
    });
  }
  var brakeBtn = fig.querySelector('[data-action="brake"]')
  if (brakeBtn != null) {
    brakeBtn.addEventListener('click', function () {
      brake_random(box.sim);
    });
  }
  var fastBtn = fig.querySelector('[data-action="fast"]')
  if (fastBtn != null) {
  fastBtn.addEventListener("click", function () {
      if (box.playSpeed == 1.5) {
        box.playSpeed=5;
        fastBtn.setAttribute('aria-pressed', 'true');
      } else {
        box.playSpeed=1.5;
        fastBtn.setAttribute("aria-pressed", "false");
    }
    });
  }

  // dont run it if you cant see it, my laptop got hot
  new IntersectionObserver(function (stuff) {
    box.visible = stuff[0].isIntersecting
  }).observe(fig);

  boxes.push(box); // push the box
  updateText(box);
  return box;
}

function tapRoad(box, e) {
  var rect = box.canvas.getBoundingClientRect();
  var x = e.clientX - rect.left - box.size / 2
  var y = e.clientY - rect.top - box.size / 2
  var dist = Math.hypot(x, y);
  var W = box.size * 0.06
  if (W < 16) {
    W = 16;
  }
  if (Math.abs(dist - box.size*0.4)>W*1.8) {
    return; // didnt tap the road
  }
  var angle = Math.atan2(y, x)
  var pos=(((angle + Math.PI / 2) / (Math.PI*2))*420 + 420) % 420;
  var best = -1; // best is -1
  var bestDist = 14;
  for (var i = 0; i < box.sim.cars.length; i++) {
    var d = Math.abs(box.sim.cars[i].pos - pos);
    if (420 - d < d) {
      d = 420 - d;
    }
    if (d < bestDist) {
         bestDist = d;
      best = i;
    }
  }
  if (best != -1) {
    brake(box.sim, best);
    if (box.id == "sim-tap") {
      document.querySelector(".tap-hint").classList.add("gone")
    }
  }
}

function resetBox(box) {
  resetSim(box.sim);
  if (box.strip != null) {
    ClearStrip(box);
  }
  if (box.id == "sim-fix") {
    makeJam();
  }
  box.showSpeed = getAverage(box.sim);
  updateText(box);
}

function updateText(box) {
  box.speedText.textContent = Math.round(box.showSpeed * 2.237); // mph

  var stopped = get_stopped(box.sim);
  var words = 'Flowing smoothly';
  var cls = "status-pill ";
  if (stopped==1) {
    words = "Jam! 1 car stopped"
    cls = "status-pill jam";
  } else if (stopped > 1) {
    words = "Jam! " + stopped + " cars stopped";
    cls = "status-pill jam"
  } else if (getSlowest(box.sim) < getAverage(box.sim) * 0.6) {
    words = "Slowing down…"
    cls = "status-pill slow";
  }
  if (box.pill.textContent != words) {
    box.pill.textContent = words
  box.pill.className = cls;
  }

   if (box.id == "sim-mystery") {
  var m = Math.floor(box.sim.time / 60);
    var s=Math.floor(box.sim.time % 60);
    if (s<10) {
     s = "0" + s;
    }
    box.extra.textContent = "Time " + m + ":" + s;
  }
}

var mystery_time = 0;

function updateBox(box, seconds) {
     box.extraTime = box.extraTime + seconds * box.playSpeed;
    while (box.extraTime >= 0.05) {
        moveCars(box.sim);
        if (box.strip != null) {
            drawStrip(box);
        }
        if (box.id == 'sim-mystery') {
            mystery_time = mystery_time + 0.05;
            if (get_stopped(box.sim) > 0 || mystery_time > 40) {
                document.getElementById("mystery-after").classList.add("on");
            }
        }
        box.extraTime = box.extraTime - 0.05;
    // without this the number jumps around too much
        box.showSpeed = box.showSpeed + (getAverage(box.sim) - box.showSpeed) * (0.05 / 6);
    }

    drawRoad(box)

    box.textTime = box.textTime + seconds;
    if (box.textTime>0.25) {
        box.textTime = 0;
        updateText(box);
    }
}

function loop(now) {
     var seconds = (now - LastTime) / 1000;
  if (seconds > 0.1) {
    seconds=0.1;
}
  LastTime = now;
  // console.log(seconds);
  for (var i = 0; i < boxes.length; i++) {
    if (boxes[i].visible == true) {
      updateBox(boxes[i], seconds);
    }
  }
   requestAnimationFrame(loop);
}


// ------------ scrolling stuff ------------

document.documentElement.classList.add("js")

var chapters = document.querySelectorAll(".chapter");
var chapterObserver=new IntersectionObserver(function (stuff) {
  for (var i = 0; i < stuff.length; i++) {
    if (stuff[i].isIntersecting) {
      stuff[i].target.classList.add("shown");
      chapterObserver.unobserve(stuff[i].target);
    }
  }
}, { threshold: 0.08 });
for (var i = 0; i < chapters.length; i++) {
  chapterObserver.observe(chapters[i]);
}

function progressBar() {
  var total = document.documentElement.scrollHeight - window.innerHeight;
  var p = 0;
  if (total > 0) {
    p = (window.scrollY / total) * 100;
  }

  document.getElementById("progress-fill").style.width = p + "%"
}
window.addEventListener("scroll", progressBar);
progressBar();


// ------------ 1 mystery ------------

var sim1 = makeSim(1.0, 1.0, true);
var box1 = makeBox("sim-mystery", sim1, false);


// ------------ 2 tap ------------

var sim2 = makeSim(0.8, 1.2, false);
var box2 = makeBox("sim-tap", sim2, true);
var hint = document.createElement("div");
hint.className = 'tap-hint';
hint.textContent = "tap any car";
document.querySelector("#sim-tap .road-wrap").appendChild(hint)


// ------------ 3 reaction ------------

var sim3 = makeSim(0.4, 1.4, true);
var box3 = makeBox("sim-reaction", sim3, true);

var slider1 = document.getElementById('reaction-time');
function slider1Change() {
  var v = parseFloat(slider1.value);
     document.getElementById("reaction-time-value").textContent = v.toFixed(1) + " s";
  var word = "";
  if (v < 0.4) {
    word = 'Really fast';
     } else if (v<0.8) {
       word = "Alert";
     } else if (v<1.2) {
    word = "Normal human"
  } else if (v < 1.6) {
    word = 'Distracted';
  } else {
    word = "Texting (plz dont)";
  }
  document.getElementById("reaction-time-word").textContent = word;
  slider1.style.setProperty("--fill", ((v - slider1.min) / (slider1.max - slider1.min)) * 100 + "%");
  sim3.reaction = v;
}
slider1.addEventListener("input", slider1Change)
slider1Change();

// reflex game
var pad = document.getElementById('reflex-pad');
var game = 'idle';
var timer1 = null;
var start_time = 0;
var my_time = 1.0;

function showPad(mode, big, small) {
  game=mode;
  pad.className = 'reflex-pad ' + mode;
  document.getElementById("reflex-title").textContent = big;
  document.getElementById("reflex-sub").textContent = small
}

function pressPad() {
  if (game == "waiting") {
    clearTimeout(timer1)
    showPad("early", "too soon :(", "wait for red. tap to try again.")
  } else if (game == 'go') {
    var sec = (performance.now() - start_time) / 1000;
    // + 0.75 because you have to move your foot in a real car
     my_time = Math.round((sec + 0.75) * 10) / 10;
    if (my_time > 2) {
      my_time=2;
    }
    showPad("idle", sec.toFixed(2) + " s", "tap to try again.");
    var nice = "";
    if (sec<0.25) {
      nice = 'thats really fast :) ';
    } else if (sec<0.35) {
      nice = "nice :) ";
    }
    document.getElementById("reflex-text").innerHTML = "you reacted in <strong>" + sec.toFixed(2) + " seconds</strong>. " + nice + "but in a car you also have to notice it, decide and move your foot to the pedal, so its more like <strong>" + my_time.toFixed(1) + " seconds</strong> for driving.";
    document.getElementById("reflex-result").hidden = false;
  } else {
    showPad("waiting", "wait for it…", "get ready…");
    timer1 = setTimeout(function () {
      showPad('go', 'BRAKE!', 'tap now!');
         start_time = performance.now();
    }, 1500 + Math.random() * 2500)
  }
}

pad.addEventListener('pointerdown', function (e) {
e.preventDefault();
  pressPad();
});
pad.addEventListener("keydown", function (e) {
  if (e.key == " " || e.key == "Enter") {
    e.preventDefault();
    pressPad();
  }
});

function useMyTime() {
  slider1.value = my_time;
  slider1Change();
  document.getElementById('sim-reaction').scrollIntoView({ behavior: 'smooth', block: 'center' });
}


// ------------ 4 gap ------------

var sim4 = makeSim(0.7, 0.8, true);
var box4 = makeBox("sim-gap", sim4, true);

// copied from slider1
var slider2 = document.getElementById("follow-gap");
function slider2Change() {
    var v = parseFloat(slider2.value);
    document.getElementById('follow-gap-value').textContent = v.toFixed(1) + ' s'
    var word = "";
    if (v<1.0) {
        word = 'Tailgater'
    } else if (v<1.5) {
         word = "Close"
    } else if (v < 2.2) {
           word = "Comfy";
    } else {
        word = "Big gap";
    }
    document.getElementById("follow-gap-word").textContent = word;
    slider2.style.setProperty('--fill', ((v - slider2.min) / (slider2.max - slider2.min)) * 100 + '%')
    sim4.follow = v;
}
slider2.addEventListener('input', slider2Change);
slider2Change();


// ------------ 5 fix ------------

var sim5 = makeSim(0.7, 0.8, false)
var plus_btn = document.querySelector('[data-action="smooth-plus"]');
var minusBtn = document.querySelector('[data-action="smooth-minus"]');
var BigGapButton = document.querySelector('[data-action="chill"]');

function purple_buttons() {
  document.getElementById("smooth-count").textContent = sim5.purple;
  if (sim5.purple >= 4) {
   plus_btn.disabled=true
  } else {
    plus_btn.disabled = false
 }
  if (sim5.purple <= 0) {
    minusBtn.disabled = true;
     } else {
    minusBtn.disabled = false;
  }
}

function makeJam() {
    sim5.purple = 0;
    sim5.follow = 0.8;
    resetSim(sim5);
    brake(sim5, 0)
  // 1200 x 0.05 = 60 seconds
    for (var i = 0; i < 1200; i++) {
        moveCars(sim5);
       }
    for (var i = 0; i < sim5.cars.length; i++) {
         sim5.cars[i].ring = 0
    }
    BigGapButton.setAttribute("aria-pressed", "false")
   purple_buttons();
}

makeJam()
var box5 = makeBox("sim-fix", sim5, true);

function addPurple() {
  if (sim5.purple<4) {
    setPurple(sim5, sim5.purple + 1);
  }
  purple_buttons();
}
function removePurple() {
if (sim5.purple > 0) {
    setPurple(sim5, sim5.purple - 1)
     }
  purple_buttons();
}
function bigGapClick() {
  if (sim5.follow == 0.8) {
    sim5.follow = 2.0;
    BigGapButton.setAttribute("aria-pressed", "true");
  } else {
    sim5.follow=0.8;
    BigGapButton.setAttribute("aria-pressed", "false");
  }
}


// ------------ 6 sandbox ------------

var sim6 = makeSim(0.8, 2.0, false);
var box6 = makeBox("sim-sandbox", sim6, true);

// copy paste x5, there is probably a better way
var slider3 = document.getElementById("sb-cars")
function slider3Change() {
  var v = parseFloat(slider3.value);
  document.getElementById("sb-cars-value").textContent = v;
  var word = "";
  if (v < 12) {
    word = "Quiet";
  } else if (v < 20) {
    word = "Normal";
  } else if (v < 30) {
    word = "Busy"
  } else {
    word = "Packed!";
  }
  document.getElementById("sb-cars-word").textContent = word;
  slider3.style.setProperty("--fill", ((v - slider3.min) / (slider3.max - slider3.min)) * 100 + "%");
 if (v != sim6.howMany) {
    sim6.howMany = v;
    resetSim(sim6);
  }
}
slider3.addEventListener('input', slider3Change);
slider3Change();

var slider4 = document.getElementById("sb-reaction");
function slider4Change() {
  var v = parseFloat(slider4.value);
  document.getElementById("sb-reaction-value").textContent = v.toFixed(1) + " s";
  var word = ""
  if (v < 0.4) {
    word = "Really fast"
  } else if (v < 0.8) {
    word = "Alert";
  } else if (v < 1.2) {
    word = "Normal human";
  } else if (v < 1.6) {
    word = 'Distracted';
  } else {
    word = "Texting (plz dont)"
  }
  document.getElementById("sb-reaction-word").textContent = word;
   slider4.style.setProperty('--fill', ((v - slider4.min) / (slider4.max - slider4.min)) * 100 + '%');
  sim6.reaction = v
}
slider4.addEventListener("input", slider4Change);
slider4Change();

var slider5 = document.getElementById("sb-gap");
function slider5Change() {
  var v = parseFloat(slider5.value);
  document.getElementById("sb-gap-value").textContent = v.toFixed(1) + " s";
  var word = '';
  if (v < 1.0) {
    word = "Tailgater";
  } else if (v < 1.5) {
    word = "Close";
  } else if (v<2.2) {
    word = 'Comfy';
  } else {
    word = "Big gap";
  }
  document.getElementById('sb-gap-word').textContent = word
  slider5.style.setProperty("--fill", ((v - slider5.min) / (slider5.max - slider5.min)) * 100 + "%");
  sim6.follow=v;
}
slider5.addEventListener('input', slider5Change);
slider5Change();

var slider6 = document.getElementById("sb-brake");
function slider6Change() {
  var v = parseFloat(slider6.value);
  document.getElementById('sb-brake-value').textContent = v.toFixed(1);
  var word = '';
  if (v < 3) {
    word = 'Gentle tap';
  } else if (v<5.5) {
    word = "Firm";
  } else {
    word = 'Slam';
  }
  document.getElementById('sb-brake-word').textContent = word
  slider6.style.setProperty("--fill", ((v - slider6.min) / (slider6.max - slider6.min)) * 100 + "%");
  sim6.brakePower=v;
}
slider6.addEventListener("input", slider6Change);
slider6Change();

var slider7 = document.getElementById('sb-smooth');
function slider7Change() {
  var v = parseFloat(slider7.value);
  document.getElementById("sb-smooth-value").textContent = v
  var word = "";
  if (v == 0) {
    word = "No helpers";
  } else if (v == 1) {
    word = '1 helper';
  } else {
    word = v + ' helpers'
  }
  document.getElementById('sb-smooth-word').textContent = word;
  slider7.style.setProperty("--fill", ((v - slider7.min) / (slider7.max - slider7.min)) * 100 + "%")
  setPurple(sim6, v);
}
slider7.addEventListener("input", slider7Change)
slider7Change();

var check = document.getElementById('sb-wobble');
check.addEventListener("change", function () {
  if (check.checked == true) {
    sim6.wobble = true
  } else {
    sim6.wobble = false;
     }

});

// var slider8 = document.getElementById("sb-trucks");  // trucks?? maybe later

requestAnimationFrame(loop)
console.log('it works!!!');
