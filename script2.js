// OLD ONE DONT USE
// cars go in a circle but they dont brake yet

var cars = []
for (var i = 0; i < 22; i++) {
cars.push(i * 19)
}

function move() {
    for (var i = 0; i < 22; i++) {
      cars[i] = cars[i] + 1; // adds 1
      if (cars[i] > 420) {
        cars[i] = 0
      }
    }
  console.log(cars)
}

// setInterval(move, 50)
