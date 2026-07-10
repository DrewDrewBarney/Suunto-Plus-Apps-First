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



//////////////////////////
// CODE TO RENDER A WHEELS
//////////////////////////

function importWheel(){
	var fs = require("fs");
	var text = fs.readFileSync("main.js", "utf8");
	var start = text.indexOf("//wheels");
	var end = text.indexOf("//endWheels");
	var wheelCode = text.substring(start + "//wheels".length, end);
	eval(wheelCode);
	return intervalWheel;
}



function renderWheel(id, top, height, wheelSpec) {	


	function colorWheel(wheel) {

		function Gaussian(x, centre, spread) {
			return Math.exp(-Math.pow((x - centre) / spread, 2));
		};

		function rgb(p) {
			var spread = 0.5;
			var red = 100 + 155 * Gaussian(p, 1, spread);
			var green = 100 + 155 * Gaussian(p, 0, spread);
			var blue = 100 + 155 * Gaussian(p, 0.5, spread);
			red = Math.floor(red);
			green = Math.floor(green);
			blue = Math.floor(blue);
			return "rgb(" + red + "," + green + "," + blue + ")";
		};

		for (var i = 0; i < wheel.length; i++) {
			wheel[i].color = rgb(i / (1 + wheel.length));
		}
	};


	// THE WHEEL CONTAINER
	var wheelContainer = Tag('div', {
		style: "width:100%;" +
			"height:" + height + "%;" +
			"left:0%;" +
			"top:" + top + "%;"
	});

	// THE WHEEL, WIDER THAN 100%, MOVES LEFT OR RIGHT
	var wheel = Tag('div', {
		id: id,
		style:
			//"to:" + String(wheelValues.AS) + ";" +
			"width:" + 42 * wheelSpec.length + "%;" +
			"height:100%;top:0%;" +
			"color:rgb(255, 255, 255);" +
			"background-color:black;" +
			"left:0%",
		class: "sp-d-s"
	});

	// NON MOVING POINTER OVER WHEEL
	var pointer = Tag('div', {
		"style":
			"width:20px; height:100%;" +
			"left:50%;" +
			"color:transparent; background-color:rgba(255, 255, 255, 0.666);"
	}, "V");



	// ACTIONABLE CODE
	//////////////////

	colorWheel(wheelSpec);


	for (var i = 0; i < wheelSpec.length; i++) {
		//console.log(i);
		var tileWidth = 100 / wheelSpec.length;
		var left = i * tileWidth;

		var tile = Tag('div', {
			style: "height:100%; top:0%; width:" + tileWidth + "%;",
			id: "-tile-" + i
		});

		var label = Tag('div',
			{
				style:
					"color:black;" +
					"width:100%;" +
					"top:calc(50% - 50%e);" +
					//"transform: translateY(-50%);" +. // does not work on watch
					" height:fit-content;" +
					"text-align: center;" +
					"overflow:visible;",
				id: "-tile-label-" + i
			}, wheelSpec[i].label);

		tile.appendAttribute("style", "left:" + left + "%; background-color:" + wheelSpec[i].color + ";");
		tile.addChild(label);
		wheel.addChild(tile);
	}


	wheelContainer.addChild(wheel);
	wheelContainer.addChild(pointer);
	return wheelContainer.render();
}

var wheels = importWheel();
console.log("\nINTERVAL WHEEL");
console.log(renderWheel("-interval-wheel", 28, 38, importWheel()));
