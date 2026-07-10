// System starts calling this about once per second after the sports app is selected
// i.e. before the exercise is actually started.
// input: contains resources specified in "in" section of the manifest.
// output: resources passed to the device (specified in "out" section of the manifest).


// Globals (if requiring producers (working code) these must be initialized in event driven methods such as the onLoad event)
////////////////////////////////////////////////////


//wheels

var intervalWheel = [
	{ label: ">", as: 10000 },
	{ label: "ok", as: 3000 },
	{ label: "<", as: 100 },
	{ label: "42", as: 42 },
	{ label: "21", as: 21 },
	{ label: "10", as: 10 },
	{ label: "5", as: 5 },
	{ label: "3", as: 3 },
	{ label: "1", as: 1 }
];

/*
var recoveryWheel = [
	{ label: "slow", as: 10000 },
	{ label: "ok", as: 3000 },
	{ label: "ultra", as: 100 },
	{ label: "m", as: 42 },
	{ label: "m/2", as: 21 },
	{ label: "x", as: 10 },
	{ label: "x", as: 5 },
	{ label: "x", as: 3 },
	{ label: "x", as: 1 }
];
*/

//endWheels


var Machine = null;



function evaluate(possiblyDodgyInput, output) {

	var result = {};

	var hack = function (args) {

		if (typeof args[0] === "object") {
			// probably all good
			////////////////////
			result.Speed = possiblyDodgyInput.Speed;
			result.Duration = possiblyDodgyInput.Duration;
			result.Distance = possiblyDodgyInput.Distance;
			result.HR = possiblyDodgyInput.HR;
		} else {
			// gash hard coded but no choice
			var arg = args[1];
			result.Speed = isNaN(arg[0]) ? 0 : arg[0];
			result.Duration = isNaN(arg[1]) ? 0 : arg[1];
			result.Distance = isNaN(arg[2]) ? 0 : arg[2];
			result.HR = isNaN(arg[3]) ? 0 : arg[3];
		}
		return result;
	};

	var show = function (cleanInput) {
		setText("#-speed", "speed: " + cleanInput.Speed.toFixed(2));
		setText("#-duration", "duration: " + cleanInput.Duration.toFixed(0));
		setText("#-distance", "distance: " + cleanInput.Distance.toFixed(0));
		setText("#-hr", "hr: " + cleanInput.HR);
		setText("#-debug", "<div style = 'width:100%; height:100%; left:calc(50%); top:calc(50%); background-color:red;'>" + " state: " + Machine.state + "</div");
		setText("#-state", "state: " + Machine.state + "");
	}

	try {

		// hack defective input when on watch
		// long term stability not guaranteed
		/////////////////////////////////////
		var cleanInput = hack(arguments);
		/////////////////////////////////////
		// end hack


		//Simulator.update(cleanInput);

		//show(cleanInput);

		Machine.update(cleanInput);
		Machine.show();

	} catch (e) {
		setText("#-error", e.toString());
	}

}


// main.js loaded and system starts calling evaluate()
function onLoad(dodgyInput, output) {
	Machine = MachineProducer();

	var mins = localStorage.getItem("last10kMins") || 90;
	var secs = localStorage.getItem("last10kSecs") || 0;
	var last10kTime = parseInt(mins) + parseInt(secs) / 60;

	Riegel.init(last10kTime);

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

	//return { template: 'debug' };

	switch (Machine.state) {
		case Machine.States.INITIAL:
			return { template: 'flash' };
		case Machine.States.STATIONARY:
			return { template: 'pause' };
		case Machine.States.STRIDERS:
			return { template: 'strides' };
		case Machine.States.RECOVERY:
		//return {template:"recovery"};
		case Machine.States.INTERVAL:
			return { template: 'interval' };
		default:
			return { template: "flash" }
	}

}

// Defines the info shown at the bottom of the exercise summary info shown after the exercise.
// These values are also provided to SuuntoApp.
// This is called when exercise ends and also when user backs from exercise start panel
// without starting the exercise.
function getSummaryOutputs(dodgyInput, output) {
}












var Tools = {

	_dump: function (value) {

		var result = "{";

		for (var key in value) {
			//systemEvent(key, value);

			switch (typeof value[key]) {
				case "function":
					result += key + "(),";
					break;
				case "object":
					result += this._dump(value[key]) + ",";
					break;
				default:
					result += key + " = " + value[key] + ",";
					break;
			}
		}
		return result + "}";
	},

	dump: function (label, value) {
		var result = this._dump(value);
		systemEvent(label, result);
	}

}





var Riegel = {
	last10kTime: 90,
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

};


var mapNormal = function (as, wheel) {


	// pad the wheel for extrapolation
	//////////////////////////////////

	// value to add to the left
	var asLowest = wheel[0].as;
	var asNextLowest = wheel[1].as;
	var padLeft = (asLowest * asLowest) / asNextLowest;

	// value to add to the right
	var asHighest = wheel[wheel.length - 1].as;
	var asNextHighest = wheel[wheel.length - 2].as;
	var padRight = (asHighest * asHighest) / asNextHighest;

	// pad the wheel with the leftmost and rightmost as values
	var bigWheel = [];
	bigWheel.push({ as: padLeft });
	for (var i = 0; i < wheel.length; i++) {
		bigWheel.push({ as: wheel[i].as });
	}
	bigWheel.push({ as: padRight });

	// add the mapping to the wheel
	///////////////////////////////
	var step = 1 / (bigWheel.length - 2);
	var p = -step / 2;
	for (var i = 0; i < (bigWheel.length); i++) {
		bigWheel[i].p = p;
		p += step;
	}

	Tools.dump("bigWheel", bigWheel);

	// as cutoffs
	var asMax = Math.sqrt(padLeft * asLowest);
	var asMin = Math.sqrt(padRight * asHighest);
	as = as < asMin ? asMin : as;
	as = as > asMax ? asMax : as;


	// find the straddling values
	var found = bigWheel.length;
	var result = 0;

	for (var i = 0; i < bigWheel.length; i++) {
		if (as >= bigWheel[i].as) {
			found = i;
			break;
		}
	}

	var as1 = bigWheel[found - 1].as;
	var as2 = bigWheel[found].as;
	var ank1 = bigWheel[found - 1].p;
	var ank2 = bigWheel[found].p;

	// interpolate geometrically
	var p = (Math.log(as) - Math.log(as1)) / (Math.log(as2) - Math.log(as1));
	result = (1 - p) * ank1 + p * ank2;
	return result;
};

var wheelLeft = function (as, wheel) {
	var wheelWidth = 42 * wheel.length;
	var p = mapNormal(as, wheel);
	var left = 50 - p * wheelWidth;
	return left;
};




var MachineProducer = function () {

	var States = Object.freeze({
		INITIAL: "INITIAL",
		STATIONARY: "STATIONARY",
		RECOVERY: "RECOVERY",
		INTERVAL: "INTERVAL",
		STRIDERS: "STRIDERS",
		ERROR: "ERROR"
	});

	var Machine = {
		AS_STATIONARY_THRESHOLD: 10000,
		AS_INTERVAL_THRESHOLD: Math.sqrt(42 * 21),
		AS_INTERVAL_STRIDERS: 0.666,
		OUT_OF_STATE_COUNT_MAX: 3,
		outOfStateCounter: 0,
		States: States,
		state: States.INITIAL,
		oldState: States.INITIAL,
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
			var showProgress = function () {
				setText("#-interval-rep", "REP " + Machine.lapCount.toFixed(0));
				setText("#-interval-lap-distance", Machine.lapDistance().toFixed(0));

				// THE LAP GRAPHIC AND NUMBER
				for (var i = 0; i < 4; i++) {
					setStyle("#-mask-" + i, "visibility", "VISIBLE");
				}

				var flash = Machine.generalCounter % 2;
				for (var i = 0; i < flash + Machine.remainder100s(); i++) {
					setStyle("#-mask-" + i, "visibility", "HIDDEN");
				}
				setText("#-interval-whole-laps", Machine.wholeLaps().toFixed(0));
				// END OF LAP GRAPHIC AND NUMBER
			};

			switch (Machine.state) {

				case Machine.States.STRIDERS:
					setText("#-strides-rep", "STRIDE " + Machine.strideCount.toFixed(0));
					setText("#-strides-distance", Machine.lapDistance().toFixed(0));
					setText("#-strides-progress", "Runfrit!");
					break;

				case Machine.States.INTERVAL:
					setStyle("#-interval-title-bar", "visibility", "VISIBLE");
					var left = wheelLeft(Riegel.AS, intervalWheel);
					setStyle("#-interval-wheel", "left", left + "%");
					showProgress();
					break;

				case Machine.States.RECOVERY:
					setStyle("#-interval-title-bar", "visibility", "HIDDEN");
					var left = wheelLeft(Riegel.AS, intervalWheel);
					setStyle("#-interval-wheel", "left", left + "%");
					showProgress();
					break;

				case Machine.States.STATIONARY:
					var lapText = "<div></div>";
					if (Machine.lapCount > 0) {
						lapText = Machine.lapCount.toFixed(0) + " REP"
					} else if (Machine.strideCount > 0) {
						lapText = Machine.strideCount.toFixed(0) + " STR"
					}
					setText("#-stationary-rep", lapText);
					setText("#-stationary-duration", Machine.lapDuration().toFixed(0));

				case Machine.States.INITIAL:

					var locations = [
						{ left: "0%", top: "0%" },
						{ left: "50%", top: "0%" },
						{ left: "50%", top: "50%" },
						{ left: "0%", top: "50%" }
					];

					for (var i = 0; i < 4; i++) {
						setStyle("#-loc-" + i, "left", locations[(Machine.generalCounter + i) % 4].left);
						setStyle("#-loc-" + i, "top", locations[(Machine.generalCounter + i) % 4].top);
					}

					break;

				default:
					break;

			}

		},

		stateControl: function () { // change of state logic

			//systemEvent(Riegel.AS);

			var currentState = Machine.States.INITIAL;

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

			//systemEvent(this.inputs.Speed);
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
				//systemEvent("time to change pace");
				playIndication("info");
			}

		},


		changeState: function (newState) {

			switch (newState) {

				case Machine.States.STRIDERS:
					this.strideCount++;
					playIndication("interval");
					break;

				case Machine.States.INTERVAL:
					this.lapCount++;
					playIndication("interval");
					// remember the recovery distance from last
					if (this.lapCount > 1 && this.state === Machine.States.RECOVERY) {
						var putative = Math.floor(this.lapDistance() / 50) * 50;
						this.targetRecoveryDistance = putative ? putative : this.targetRecoveryDistance;
					}
					break;

				case Machine.States.RECOVERY:
				case Machine.States.STATIONARY:
					if (this.state === Machine.States.INTERVAL) {
						// ok, dropped back from interval, but was it long enough to count for a lap and for next lap alarm indication
						var quantizedIntervalDistance = Math.floor(this.lapDistance() / 50) * 50;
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


		scrape: function (cleanInput) {
			this.inputs.Duration = cleanInput.Duration;
			this.inputs.Distance = cleanInput.Distance;
			this.inputs.Speed = cleanInput.Speed;
			this.inputs.HR = cleanInput.HR; // suunto native hr in Hz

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
		distance: 5,
		speed: 0.2
	},
	warm: {
		name: "warmup",
		distance: 50,
		speed: 2.5
	},
	interval: {
		name: "interval",
		distance: 50,
		speed: 3.3
	},
	longInterval: {
		name: "longInterval",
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
		speed: 2.8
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
			workoutPhases.recovery,
			workoutPhases.interval,
			workoutPhases.recovery,
			workoutPhases.interval,
			workoutPhases.recovery,
			workoutPhases.stride,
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
		//Tools.dump("Sim current step", this.currentStep());

	},

	currentStep: function () {
		return this.steps[this.cursor];
	}
}


var Simulator = {

	totalDistance: 0,
	startOfLapDistance: 0,
	speed: 0,


	update: function (cleanInput) {

		cleanInput.Speed = Workout.currentStep().speed * (1 + 0.01 * Math.sin(cleanInput.Duration));
		this.totalDistance += cleanInput.Speed; // 1 sec update approx, speed in meters per 	second	


		var lapDistance = this.totalDistance - this.startOfLapDistance;
		setText("#-comment", "lapDistance: " + lapDistance.toFixed(0));

		if (lapDistance > Workout.currentStep().distance) {
			Workout.advance();
			this.startOfLapDistance = this.totalDistance;
		}

		cleanInput.Distance = this.totalDistance;

	}


}



/*
function onEvent(input, output, eventId) {
  systemEvent("button " + eventId + " was pressed");
  
  // You could also override the long button presses in the .html file
  // by replacing the onLongPressStart with your own functionality, like
  // onLongPressStart="$.put('/Zapp/{zapp_index}/Event', 1, null, 'int32');"
}
*/



