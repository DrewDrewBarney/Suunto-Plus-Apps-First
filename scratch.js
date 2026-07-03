
/*

var ASToWheel = {

    initialized: false,
    step: 1 / 7,
    mapAnchors: [

    ],

    init: function () {
        if (this.initialized) return;

        var wheelASvalues = [1e6, 42, 21, 10, 5, 3, 1, 1e-6];
        var len = wheelASvalues.length;
        for (var i = 0; i < len; i++) {
            this.mapAnchors.push([wheelASvalues[i], i / len]);
        }


    },

    mapNormal: function (as) {
        this.init();

        var found = this.mapAnchors.length;
        var result = 0;

        for (var i = 0; i < this.mapAnchors.length; i++) {
            if (as >= this.mapAnchors[i][0]) {
                found = i;
                break;
            }
        }

        if (found === 0) { // as larger or equal to first value, so mapped or clipped to left edge
            result = 0.0;
        } else if (found === this.mapAnchors.length) { // as smaller than last value, so clipped to right edge
            result = 1.0;
        } else {

            var as1 = this.mapAnchors[found - 1][0];
            var ank1 = this.mapAnchors[found - 1][1];
            var as2 = this.mapAnchors[found][0];
            var ank2 = this.mapAnchors[found][1];

            var p = (Math.log(as) - Math.log(as1)) / (Math.log(as2) - Math.log(as1));
            result = (1 - p) * ank1 + p * ank2;

        }
        return result;
    },

    getLeft: function (as, wheelWidth) {
        var p = this.mapNormal(as);
        return (0.25 - p) * wheelWidth;
    }

}

ASToWheel.mapNormal(0);

for (var as = 0; as < 100; as++) {
    console.log(ASToWheel.mapNormal(as));
}



function Tag(name, attributes, text) {

    return {

        name: name || "div",
        attributes: attributes || {},
        children: [],
        text: text || "",

        add: function (child) {
            this.children.push(child);
        },

        attr: function (name, value) {
            this.attributes[name] = value;
        },

        renderAttributes: function () {
            var result = '';
            for (var key in this.attributes){
                result += (" " + key + '="' + this.attributes[key]+'"');
            }
            return result;
        },

        renderChildren: function () {
            var result = "";
            for (var i = 0; i < this.children.length; i++) {
                result += this.children[i].render();
            };
            return result;
        },

        render: function () {
            var result = "<" + this.name;
            result += this.renderAttributes(); 
            result += ">";
            result += this.renderChildren();
            result +=  "</" + this.name + ">";
            return result;
        }
    };
}

var div1 = Tag("div", { "style": "color:red;", "id":"idcrappy" });
var div2 = Tag("div");
div1.add(div2);

console.log(div1.render());

*/


 var Gaussian = function(x, centre, spread){
    return Math.exp(-Math.pow((x-centre)/spread, 2));
}

console.log(Gaussian(2,0,2));