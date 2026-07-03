// System starts calling this about once per second after the sports app is selected
// i.e. before the exercise is actually started.
// input: contains resources specified in "in" section of the manifest.
// output: resources passed to the device (specified in "out" section of the manifest).


// Globals (if requiring producers (working code) these must be initialized in event driven methods such as the onLoad event)
////////////////////////////////////////////////////

var Machine = null;
var ASrecoveryWheel = null;
var ASintervalWheel = null;



function evaluate(input, output) {

  try {

    Simulator.update(input);
    Machine.update(input);
    Machine.show();

  } catch (e) {
    systemEvent("Exception: " + e);
  }

}


// main.js loaded and system starts calling evaluate()
function onLoad(input, output) {
  Machine = MachineProducer();

  ASrecoveryWheel = WheelProducer([
    { label: "slow", value: 10000 },
    { label: "ok", value: 3000 },
    { label: "fast", value: 42 }
  ]);

  ASintervalWheel = WheelProducer([
    { label: "21", value: 21 },
    { label: "10", value: 10 },
    { label: "5", value: 5 },
    { label: "3", value: 3 },
    { label: "1", value: 1.5 }
  ]);

  var mins = localStorage.getItem("last10kMins");
  var secs = localStorage.getItem("last10kSecs");
  var last10kTime = parseInt(mins) + parseInt(secs) / 60;
  Riegel.init(last10kTime);

  try{
    Machine.show();
  }catch (e) {
    systemEvent("Exception: " + e);
  }
}

/* Other available callbacks:
function onExerciseStart() {}    // Is evaluated on exercise start
function onExercisePause() {}    // Is evaluated on exercise pause
function onExerciseContinue() {} // Is evaluated when continuing exercise after pause
function onLap() {}              // Is evaluated on every lap change
function onAutoLap() {}          // Is evaluated on every autolap change
function onInterval() {}         // Is evaluated on interval
function onPoolLength() {}       // Is evaluated after each pool length (swimming)
*/

// Is evaluated when a user enters the SuuntoPlus sports app screen the first
// time and when the screen is reloaded. Essentially defines what is shown on
// the screen by returning the wanted HTML template.
function getUserInterface() {
  switch (Machine.state) {
    case Machine.States.NULL:
      return { template: 'flash' };
    case Machine.States.STATIONARY:
      return { template: 'pause' };
    case Machine.States.RECOVERY:
      return { template: 'recovery' };
    case Machine.States.INTERVAL:
      return { template: 'interval' };
    case Machine.States.STRIDERS:
      return { template: 'strides' };
  }
  //return { template: 'main' };
}

// Defines the info shown at the bottom of the exercise summary info shown after the exercise.
// These values are also provided to SuuntoApp.
// This is called when exercise ends and also when user backs from exercise start panel
// without starting the exercise.
function getSummaryOutputs(input, output) {
}













var Tools = {

  _dump: function (value) {
    //systemEvent("value pre _dump", "= "+value);

    var result = "{";

    for (var key in value) {
      //systemEvent(key, value);

      switch (typeof value[key]) {
        case "function":
          result += key + "(),";
          break;
        case "object":
          result += this._dump(value[key]);
          break;
        default:
          result += key + " = " + value[key] + ",";
          break;
      }
    }
    return result + "}";
  },

  dump: function (label, value) {
    //systemEvent("value pre dump", "= "+value);
    var result = this._dump(value);
    systemEvent("DUMPING " + label, result);
  },

  Gaussian: function (x, centre, spread) {
    return Math.exp(-Math.pow((x - centre) / spread, 2));
  },

  Spectrum: function (p) {
    var spread = 0.5;
    var red = 255 * Tools.Gaussian(p, 1, spread);
    var green = 255 * Tools.Gaussian(p, 0, spread);
    var blue = 255 * Tools.Gaussian(p, 0.5, spread);
    red = Math.floor(red);
    green = Math.floor(green);
    blue = Math.floor(blue);

    return "rgb(" + red + "," + green + "," + blue + ")";
  }

}





var Riegel = {
  last10kTime: null,
  pace: null,
  AS: null,

  init: function (last10kTime) {
    this.last10kTime = last10kTime;
  },

  update: function (speed) {
    if (speed) {
      this.pace = 1000.0 / (60 * speed);
      var a = this.pace * Math.pow(10, 1.06) / this.last10kTime;
      this.AS = Math.pow(a, 1 / (1.06 - 1));
    } else {
      this.AS = 1e6;
    }
  },

}



var WheelProducer = function (wheelValues) {
  var result = {
    wheelWidth: 100,
    //mapAnchors: wheelValues,

    init: function () {
      var len = wheelValues.length;


      this.wheelWidth = 50 * len;



      for (var i = 0; i < len; i++) {
        wheelValues[i].color = Tools.Spectrum(i / len);
        wheelValues[i].p = i / len;
      };
      //Tools.dump("wheel values", wheelValues);
    },

    mapNormal: function (as) {
      //this.init();

      var found = wheelValues.length;
      var result = 0;

      for (var i = 0; i < wheelValues.length; i++) {
        if (as >= wheelValues[i].value) {
          found = i;
          break;
        }
      }

      if (found === 0) { // as larger or equal to first value, so mapped or clipped to left edge
        result = 0.0;
      } else if (found === wheelValues.length) { // as smaller than last value, so clipped to right edge
        result = 1.0;
      } else {

        var as1 = wheelValues[found - 1].value;
        var ank1 = wheelValues[found - 1].p;
        var as2 = wheelValues[found].value;
        var ank2 = wheelValues[found].p;

        //Tools.dump("wheel values ", wheelValues);

        var p = (Math.log(as) - Math.log(as1)) / (Math.log(as2) - Math.log(as1));
        result = (1 - p) * ank1 + p * ank2;

      }
      return result;
    },

    renderWheel: function () {

      // THE WHEEL, WIDER THAN 100%, MOVES LEFT OR RIGHT
      var wheel = Tag('div', {
        "style": "visibility:visible;width:" + this.wheelWidth + "%;height:100%;top:0%;" +
          "color:rgb(0, 0, 0);" +
          "background-color:" + wheelValues[0].color + ";" +
          //"left:0%"
          "left:" + (50 - this.wheelWidth * this.mapNormal(Riegel.AS)) + "%;"
      });
      //Tools.dump("wheel background", wheel);
      //systemEvent("mapNormal ", this.mapNormal(Riegel.AS));

      //return "<h1>nada</h1>";
      // THE POINTER

      var pointer = Tag('div', {
        "style":
          "width:5px; height:100%;" +
          "left:" + 100 * this.mapNormal(Riegel.AS) + "%;" +
          "color:transparent; background-color:rgba(255, 255, 255, 0.666);"
      }, "V");


      var width = 100 / wheelValues.length;

      for (var i = 0; i < wheelValues.length; i++) {
        var left = i * width;

        var tile = Tag('div', { "style": "height:100%; top:0%; width:" + width + "%;" });

        var label = Tag('div',
          {
            "style":
              "width:100%;" +
              "top:calc(50%);" +
              "transform: translateY(-50%);" +
              " height:fit-content;" +
              "text-align: center;" +
              "overflow:visible;"
          }, wheelValues[i].label);

        tile.appendAttribute("style", "left:" + left + "%; background-color:" + wheelValues[i].color + ";");
        tile.addChild(label);
        wheel.addChild(tile);
      }
      wheel.addChild(pointer);

      //systemEvent("html = ", wheel.render());
      //systemEvent("wheel", wheel.render());
      return wheel.render();
    }
  }
  result.init();
  return result;
}






var MachineProducer = function () {

  var States = Object.freeze({
    NULL: "NULL",
    STATIONARY: "STATIONARY",
    RECOVERY: "RECOVERY",
    INTERVAL: "INTERVAL",
    STRIDERS: "STRIDERS"
  });

  var Machine = {
    AS_STATIONARY_THRESHOLD: 10000,
    AS_INTERVAL_THRESHOLD: Math.sqrt(42 * 21),
    AS_INTERVAL_STRIDERS: 0.666,
    OUT_OF_STATE_COUNT_MAX: 3,
    outOfStateCounter: 0,
    States: States,
    state: States.NULL,
    oldState: States.NULL,
    generalCounter: 0,
    lapCount: 0,
    strideCount: 0,
    startOfPhaseDistance: 0,
    startOfPhaseTime: 0,
    targetIntervalDistance: 0,
    targetRecoveryDistance: 0,
    inputs: {
      "Distance": null,
      "Duration": null,
      "Speed": null,
      "HR": null
    },

    show: function () {

      // helper function
      var showProgress = function (target) {
        setText("#-" + target + "-rep", "REP " + Machine.lapCount.toFixed(0));
        setText("#-" + target + "-whole-laps", Machine.wholeLaps().toFixed(0));
        setStyle("#-interval-whole-laps", "color", Machine.wholeLaps() ? "WHITE" : "GREEN");
        if (!Machine.remainder100s()) setStyle("#-" + target + "-whole-laps", "border-color", "rgb(218, 72, 109)");
        setStyle("#-" + target + "-whole-laps", activeBorder + "-color", Machine.generalCounter % 2 ? "white" : "rgb(218, 72, 109)");
        setStyle("#-" + target + "-whole-laps", lastActiveBorder + "-color", "white");
        setText("#-" + target + "-lap-distance", Machine.lapDistance().toFixed(0));
      };

      //systemEvent("renderwheel", ASToWheel.renderWheel());
      var activeBorders = ["border-bottom", "border-right", "border-top", "border-left"];
      var activeBorder = activeBorders[Machine.remainder100s()];
      var lastActiveBorder = Machine.remainder100s() ? activeBorders[Machine.remainder100s() - 1] : null;
      //systemEvent("activeBorder", activeBorder);
      switch (Machine.state) {

        case Machine.States.STRIDERS:
          setText("#-strides-rep", "STRIDE " + Machine.strideCount.toFixed(0));
          setText("#-strides-distance", Machine.lapDistance().toFixed(0) + "m");
          setText("#-strides-progress", "Runfrit!");
          break;

        case Machine.States.INTERVAL:
          setText("#-interval-wheel-container", ASintervalWheel.renderWheel());
          showProgress("interval");
          break;

        case Machine.States.RECOVERY:
          setText("#-recovery-wheel-container", ASrecoveryWheel.renderWheel());
          showProgress("recovery");
          break;

        case Machine.States.STATIONARY:
          var lapText = "<div></div>";
          if (Machine.lapCount > 0) {
            lapText = Machine.lapCount.toFixed(0) + " REP"
          } else if (Machine.strideCount > 0) {
            lapText = Machine.strideCount.toFixed(0) + " STR"
          }
          setText("#-stationary-rep", lapText);
          setText("#-stationary-duration", Machine.lapDuration().toFixed(0) + "s");
          setStyle("#-snake", "border-width", "0px");
          switch (this.generalCounter % 4) {
            case 0:
              setStyle("#-snake", "border-left-width", "10px");
              break;
            case 1:
              setStyle("#-snake", "border-top-width", "10px");
              break;
            case 2:
              setStyle("#-snake", "border-right-width", "10px");
              break;
            case 3:
              setStyle("#-snake", "border-bottom-width", "10px");
              break;
          }

        case Machine.States.NULL:
          var flashRingColors = ["RED", "GREEN", "BLUE", "YELLOW"];
          setStyle("#-flash-border", "border-top-color", flashRingColors[(Machine.generalCounter+3) % 4]);
          setStyle("#-flash-border", "border-right-color", flashRingColors[(Machine.generalCounter + 2) % 4]);
          setStyle("#-flash-border", "border-bottom-color", flashRingColors[(Machine.generalCounter + 1) % 4]);
          setStyle("#-flash-border", "border-left-color", flashRingColors[(Machine.generalCounter + 0) % 4]);
          break;

        default:
          break;

      }

    },

    stateControl: function () { // change of state logic

      var currentState = Machine.States.NULL;

      if (Riegel.AS < this.AS_INTERVAL_STRIDERS) {
        currentState = Machine.States.STRIDERS;
      } else if (Riegel.AS < this.AS_INTERVAL_THRESHOLD) {
        currentState = Machine.States.INTERVAL;
      } else if (Riegel.AS < this.AS_STATIONARY_THRESHOLD) {
        currentState = Machine.States.RECOVERY;
      } else {
        currentState = Machine.States.STATIONARY;
      }

      if (currentState !== this.state) {
        if (this.outOfStateCounter < this.OUT_OF_STATE_COUNT_MAX) {
          this.outOfStateCounter++;
        } else {
          this.outOfStateCounter = 0;
          this.changeState(currentState);
        }
      } else {
        if (this.outOfStateCounter > 0) {
          this.outOfStateCounter--;
        }
      }

    },


    update: function (input) {

      this.scrape(input);

      Riegel.update(this.inputs.Speed);

      this.stateControl();

      this.processState();
    },


    processState: function () {

      this.generalCounter++;

      var gap = null;

      switch (this.state) {
        case Machine.States.INTERVAL:
          gap = this.targetIntervalDistance ? this.targetIntervalDistance - this.lapDistance() : null;
          break;
        case Machine.States.RECOVERY:
          gap = this.targetRecoveryDistance ? this.targetRecoveryDistance - this.lapDistance() : null;
          break;
        default:
          gap = 0;
          break;
      }

      if (gap > 0 && gap < 15) {
        systemEvent("time to change pace");
        playIndication("info");
      }

    },


    changeState: function (newState) {

      switch (newState) {

        case Machine.States.STRIDERS:
          this.strideCount++;
          break;

        case Machine.States.INTERVAL:
          this.lapCount++;
          playIndication("interval");
          // remember the recovery distance from last
          if (this.lapCount > 1 && this.state === Machine.States.RECOVERY) {
            var putative = Math.floor(this.lapDistance() / 100) * 100;
            this.targetRecoveryDistance = putative ? putative : this.targetRecoveryDistance;
          }
          break;

        case Machine.States.RECOVERY:
        case Machine.States.STATIONARY:
          if (this.state === Machine.States.INTERVAL) {
            // ok, dropped back from interval, but was it long enough to count for a lap and for next lap alarm indication
            var quantizedIntervalDistance = Math.floor(this.lapDistance() / 100) * 100;
            if (quantizedIntervalDistance > 0) {
              this.targetIntervalDistance = quantizedIntervalDistance;
            } else {
              // undo the lap increment as interval not long enough
              this.lapCount = this.lapCount > 0 ? this.lapCount - 1 : this.lapCount;
              //systemEvent("undoing lap count");
            }
          }
          break;

        default: break;
      }

      // update the state
      //systemEvent("state", newState);
      this.oldState = this.state;
      this.state = newState;
      this.startOfPhaseDistance = this.inputs.Distance;
      this.startOfPhaseTime = this.inputs.Duration;
      unload();

      //systemEvent("Machine now in state ", this.state);
    },

    lapDistance: function () {
      return this.inputs.Distance - this.startOfPhaseDistance;
    },

    lapDuration: function () {
      return this.inputs.Duration - this.startOfPhaseTime;
    },

    wholeLaps: function () {
      return Math.floor(this.lapDistance() / 400);
    },

    remainder100s: function () {
      return Math.floor(this.lapDistance() / 100) % 4;
    },

    /*
    remainder: function(){
      return this.lapDistance() - 100 * this.hundreds();
    },

    
    lapDistanceBreakdownHTML: function () {
      var laps = Math.floor(this.lapDistance() / 400)
      var plus100s = Math.floor((this.lapDistance() % 400) / 100);
      var remainder = ("00" + this.lapDistance() % 100).slice(-2);
      return laps + "<sub style='color:lightgreen;margin-left:0.25em;'>" + plus100s + "<sub style='color:white;margin-left:0.25em;'>" + remainder + "</sub></sub";
    },
    */


    scrape: function (input) {
      this.inputs.Duration = input.Duration;
      this.inputs.Distance = input.Distance;
      this.inputs.Speed = input.Speed;
      this.inputs.HR = input.HR; // suunto native hr in Hz

      //Tools.dump("this.input", this.input);

    }

  }
  return Machine;
}


////////////////////
// S I M U L A T O R
////////////////////


var workoutPhases = {
  ready: {
    name: "ready",
    distance: -1,
    speed: 0
  },
  pause: {
    name: "pause",
    distance: 50,
    speed: 0
  },
  warm: {
    name: "warmup",
    distance: 50,
    speed: 2.5
  },
  interval: {
    name: "interval",
    distance: 500,
    speed: 3.3
  },
  stride: {
    name: "stride",
    distance: 50,
    speed: 4
  },
  recovery: {
    name: "recovery",
    distance: 50,
    speed: 2.6
  },
  cool: {
    name: "cool",
    distance: 50,
    speed: 2.4
  },
  finished: {
    name: "finished",
    distance: 1e12,
    speed: 0.0
  }
}


var Workout = {
  cursor: 0,
  steps:
    [
      workoutPhases.ready,
      workoutPhases.interval,

      workoutPhases.stride,
      workoutPhases.recovery,
      workoutPhases.pause,

      /*
      workoutPhases.stride,
      workoutPhases.recovery,
      */
      workoutPhases.warm,
      workoutPhases.interval,
      workoutPhases.recovery,


      workoutPhases.cool,
      workoutPhases.finished
    ],

  advance: function () {
    if (this.cursor < this.steps.length - 1) {
      this.cursor++;
    }
    //systemEvent("workout advanced to ", this.currentStep().name);
    Tools.dump("Sim current step", this.currentStep());

  },

  currentStep: function () {
    return this.steps[this.cursor];
  }
}


var Simulator = {

  input: null,
  startDistance: 0,

  update: function (input) {
    this.input = input;
    var lapDistance = input.Distance - this.startDistance;

    if (lapDistance > Workout.currentStep().distance) {
      Workout.advance();
      this.startDistance = input.Distance;
      //Tools.dump("Simpulator", this);
      //Tools.dump("input", input);
    }

    input.Speed = Workout.currentStep().speed * (1 + 0.01 * Math.sin(input.Duration));
  },

}



/*
function onEvent(input, output, eventId) {
  systemEvent("button " + eventId + " was pressed");
  
  // You could also override the long button presses in the .html file
  // by replacing the onLongPressStart with your own functionality, like
  // onLongPressStart="$.put('/Zapp/{zapp_index}/Event', 1, null, 'int32');"
}
*/





///////////////////////
// BASIC HTML RENDERER
///////////////////////

var Tag = function (name, attributes, text) {

  return {

    name: name || "div",
    attributes: attributes || {},
    children: [],
    text: text || "",

    addChild: function (child) {
      this.children.push(child);
    },

    appendAttribute: function (name, value) {
      this.attributes[name] = this.attributes[name] ? this.attributes[name] + value : value;
    },

    _renderAttributes: function () {
      var result = '';
      for (var key in this.attributes) {
        result += (" " + key + '="' + this.attributes[key] + '"');
      }
      return result;
    },

    _renderChildren: function () {
      var result = "";
      for (var i = 0; i < this.children.length; i++) {
        result += this.children[i].render();
      };
      return result;
    },

    _renderText: function () {
      return this.text;
    },

    render: function () {
      var result = "<" + this.name;
      result += this._renderAttributes();
      result += ">";
      result += this._renderText();
      result += this._renderChildren();
      result += "</" + this.name + ">";
      return result;
    }
  };
}


