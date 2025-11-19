
var canvas;
var gl;
var points;

var modelViewLoc;
var colorLoc;
var vPosition;

var listaDeFormas = []; // Guarda  triângulos e quadrados
var idContador = 0;

//variaveis de controle do mouse
var arrastando = false;
var modo='TRANSLACAO';
var ultimoMouseX = 0;       // for variacao de movimento 
var ultimoMouseY = 0;
function mudarModo(novoModo) {
    modo = novoModo;
    console.log("Modo alterado para: " + modo);
}

//converter de pixels o coordenadas normalizadas
function getPosicaoMouse(canvas, evt) {
    var rect = canvas.getBoundingClientRect();
    // pixel -> (-1 a 1)
    var x = 2 * (evt.clientX - rect.left) / canvas.width - 1; //pega posicao mouse canvas/width e tranforma em pixels por %
    // Inverte o Y porque no canvas o Y cresce para baixo, mas no WebGL cresce para cima
    var y = 2 * (canvas.height - (evt.clientY - rect.top)) / canvas.height - 1;
    return vec2(x, y);
}

window.onload = function init()
{
    canvas = document.getElementById( "gl-canvas" );
    
    gl = WebGLUtils.setupWebGL( canvas );
    if ( !gl ) { alert( "WebGL isn't available" ); }
    //  Configure WebGL
    gl.viewport( 0, 0, canvas.width, canvas.height );
    gl.clearColor( 1.0, 1.0, 1.0, 1.0 );
    //  Load shaders and criar programa na GPU
    var program = initShaders( gl, "vertex-shader", "fragment-shader" );
    gl.useProgram( program );

    // get endereços var`s no shader
    modelViewLoc = gl.getUniformLocation(program, "uModelView");//matriz
    colorLoc = gl.getUniformLocation(program, "uColor");//cor
    vPosition = gl.getAttribLocation(program, "vPosition");//vertices
    
    // Load the data into the GPU
    var vBuffer = gl.createBuffer();//cria a area de buffer
    gl.bindBuffer( gl.ARRAY_BUFFER, vBuffer );// ativa o buffer
    
    //leitura de vertices
    gl.vertexAttribPointer(vPosition, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(vPosition);
    
    //eventos do mouse
    canvas.addEventListener("mousedown", function(event) {
        var mouse = getPosicaoMouse(canvas, event); // Coord. WebGL
        
        // do fim pro começo, pra selecionar o obj de cima
        var clicouEmAlgo = false;

         ultimoMouseX = event.clientX;//pos p/ rotacao
         ultimoMouseY = event.clientY;

        for (var i = listaDeFormas.length - 1; i >= 0; i--) {
            var obj = listaDeFormas[i];
           
            //Detcar colisao 
            ///Cálculo da Distância T pit
            var dist = Math.sqrt( Math.pow(mouse[0] - obj.posicao[0], 2) + 
                                  Math.pow(mouse[1] - obj.posicao[1], 2) );//  distância entre o mouse e o centro do objeto
            
            //zona de clique, caso esteja em uma distancia menor q 0.2*escala
            var raioClique = 0.2 * obj.escala[0]; 

            if (dist < raioClique && !clicouEmAlgo) {//colidiu
                // Clicou dentro do objeto e não tinha clicado em outro ainda
                obj.selecionado = true; 
                clicouEmAlgo = true;    
                arrastando = true;
                
            } else {
                // Se clicou fora ou já selecionou outro, desmarca este
                obj.selecionado = false; 
            }
        }
    });
    //soltou mousse
    canvas.addEventListener("mouseup", function(event) {
        arrastando = false;
    });

    //arrastou o mouse
    canvas.addEventListener("mousemove", function(event) {
        if (!arrastando) {//mouse n pressionado
            return;
        }
        var mouse = getPosicaoMouse(canvas, event);
        //pos mouse rotacao
        var mouseX = event.clientX;
        var mouseY = event.clientY;

        // Pwrcorre a lista e acha objeto selecionado pra mover
        for (var i = 0; i < listaDeFormas.length; i++) {
            var obj = listaDeFormas[i];

            if (obj.selecionado) {
                if (modo==='TRANSLACAO') {
                // posição do objeto é igual a do mouse
                obj.posicao[0] = mouse[0]; // X
                obj.posicao[1] = mouse[1]; // Y
                }
                else if (modo==='ROTACAO') {
                    //variaçao horizontal
                    var deltaX = mouseX - ultimoMouseX;
                    obj.rotacao += deltaX * 2.0;//+dif ao ang atual
                }
                else if (modo==='ESCALA') {
                    //variaçao horizontal, dir(aumento) e esq(diminui)
                    var deltaX = mouseX - ultimoMouseX;
                    var fatorMudanca = deltaX * 0.01;

                    obj.escala[0] += fatorMudanca; // Escala X
                    obj.escala[1] += fatorMudanca; // Escala Y
                    // Se ficar menor que 0.1, travamos em 0.1.
                    if (obj.escala[0] < 0.1) obj.escala[0] = 0.1;
                    if (obj.escala[1] < 0.1) obj.escala[1] = 0.1;
                }
            }
        }
        //att posicao mouse
        ultimoMouseX = mouseX;
        ultimoMouseY = mouseY;
    });
    
    render();
};

//criacao da forma
function criarForma(tipo, vertices) {
    return {
        id: idContador++,
        tipo: tipo,       
        vertices: vertices, 
        
        // Transformações (Começam zeradas)
        posicao: vec2(0.0, 0.0), 
        escala: vec2(1.0, 1.0),
        rotacao: 0.0,
    
        cor: vec4(Math.random(), 0.0, 0.0, 1.0), // Vermelho 
        selecionado: false
    };
}
//adicionando a formas
function adicionarTriangulo() {
    // Cria vértices em torno do (0,0)
    var v = [
        vec2(0.0, 0.2),
        vec2(-0.2, -0.2),
        vec2(0.2, -0.2)
    ];
    var obj = criarForma("triangulo", v);
    listaDeFormas.push(obj);
}

function adicionarQuadrado() {
    // Cria quadrado em torno do (0,0) usando Triangle Strip
    var v = [
        vec2(-0.2, 0.2), // Topo Esq
        vec2(-0.2, -0.2), // Baixo Esq
        vec2(0.2, 0.2),  // Topo Dir
        vec2(0.2, -0.2)   // Baixo Dir
    ];
    var obj = criarForma("quadrado", v);
    obj.cor = vec4(0.0, 0.0, 1.0, 1.0); // Azul
    listaDeFormas.push(obj);
}


function render() {
    gl.clear(gl.COLOR_BUFFER_BIT);

    for (var i = 0; i < listaDeFormas.length; i++) {
        var obj = listaDeFormas[i];

        //  CALCULAR MATRIZES
        
        var S = scalem(obj.escala[0], obj.escala[1], 1.0);
        var R = rotate(obj.rotacao, vec3(0, 0, 1)); // no eixo Z
        var T = translate(obj.posicao[0], obj.posicao[1], 0.0);

        // MatFinal = T * R * S
        var matrixFinal = mult(T, mult(R, S));

        // ENVIAR DADOS PARA GPU
        gl.uniformMatrix4fv(modelViewLoc, false, flatten(matrixFinal));
        
        var corFinal = obj.selecionado ? vec4(0.0, 1.0, 0.0, 1.0) : obj.cor;
        gl.uniform4fv(colorLoc, flatten(corFinal));

        gl.bufferData(gl.ARRAY_BUFFER, flatten(obj.vertices), gl.STATIC_DRAW);

        //  DESENHARS
        if (obj.tipo === "triangulo") {
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else if (obj.tipo === "quadrado") {
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
    }

    requestAnimFrame(render);
}