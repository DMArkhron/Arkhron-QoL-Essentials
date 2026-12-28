// Visão do mestre: clareia a cena, revela a névoa e mostra todos os tokens, só na tela do mestre.
// Adaptado do GM Vision 2.0.5, © 2023 dev7355608, licença MIT (LICENSES/GM-Vision.MIT.txt).
const ID="arkhron-qol",ENABLED="gmVision",ACTIVE="gmVisionActive",ORIGINAL="gm-vision";
let tr=key=>key,installed=false,active=false,revealFog=null,hatch=null,HatchFilter=null;

const hasCanvas=()=>!game.settings.get("core","noCanvas");
const originalActive=()=>game.modules.get(ORIGINAL)?.active===true;
export const isGMVisionAvailable=()=>installed;
export const isGMVisionActive=()=>installed&&active;

/* -------------------------------------------- */
/*  Filtros                                     */
/* -------------------------------------------- */

const HATCH_VERTEX=`
  attribute vec2 aVertexPosition;
  uniform vec4 inputSize;
  uniform vec4 outputFrame;
  uniform mat3 projectionMatrix;
  uniform vec2 origin;
  uniform mediump float thickness;
  varying vec2 vTextureCoord;
  varying float vOffset;
  void main() {
    vTextureCoord = (aVertexPosition * outputFrame.zw) * inputSize.zw;
    vec2 position = aVertexPosition * max(outputFrame.zw, vec2(0.0)) + outputFrame.xy;
    vec2 offset = position - origin;
    vOffset = (offset.x + offset.y) / (1.414213562373095 * 2.0 * thickness);
    gl_Position = vec4((projectionMatrix * vec3(position, 1.0)).xy, 0.0, 1.0);
  }
`;
const HATCH_FRAGMENT=`
  varying vec2 vTextureCoord;
  varying float vOffset;
  uniform sampler2D uSampler;
  uniform mediump float thickness;
  void main() {
    float x = abs(vOffset - floor(vOffset + 0.5)) * 2.0;
    float y0 = clamp((x + 0.5) * thickness + 0.5, 0.0, 1.0);
    float y1 = clamp((x - 0.5) * thickness + 0.5, 0.0, 1.0);
    float y = y0 - y1;
    float alpha = texture2D(uSampler, vTextureCoord).a * 0.25;
    gl_FragColor = vec4(y, y, y, 1.0) * alpha;
  }
`;

/** Hachura sobre os tokens que não seriam vistos normalmente. */
export function createHatchFilter(Base,generation){
  class ArkhronHatchFilter extends Base{
    static _createVertexShader(){return HATCH_VERTEX;}
    static _createFragmentShader(){return HATCH_FRAGMENT;}
    static defaultUniforms={origin:{x:0,y:0},thickness:1};
    apply(filterManager,input,output,clearMode,currentState){
      const transform=currentState.target.worldTransform;
      this.uniforms.origin.x=transform.tx;
      this.uniforms.origin.y=transform.ty;
      this.uniforms.thickness=4*canvas.dimensions.uiScale*canvas.stage.scale.x;
      super.apply(filterManager,input,output,clearMode,currentState);
    }
  }
  // Única diferença entre versões: a V13 lê propriedades; a V14 chama os métodos _create*.
  if(generation<14)Object.defineProperties(ArkhronHatchFilter,{
    vertexShader:{get(){return HATCH_VERTEX;}},
    fragmentShader:{get(){return HATCH_FRAGMENT;}}
  });
  return ArkhronHatchFilter;
}

/** Clareia a iluminação da cena sem mudar a cena. */
export function extendMaskingFilter(Base){
  return class extends Base{
    static defaultUniforms={...super.defaultUniforms,arkhronGMVision:false};
    static fragmentHeader=`${super.fragmentHeader}
      uniform bool arkhronGMVision;
    `;
    static fragmentPostProcess(postProcessModes){
      return `${super.fragmentPostProcess(postProcessModes)}
        if (mode == ${this.FILTER_MODES.ILLUMINATION} && arkhronGMVision) {
          finalColor.rgb = sqrt(finalColor.rgb) * 0.5 + 0.5;
        }
      `;
    }
  };
}

/* -------------------------------------------- */
/*  Tokens                                      */
/* -------------------------------------------- */

export function extendToken(Base){
  return class extends Base{
    get isVisible(){
      const visible=super.isVisible;
      // Desligada, nada muda em relação ao Foundry.
      if(!active)return visible;
      if(visible){if(this.document.hidden)this.detectionFilter=hatchFilter();return true;}
      const reveal=(this._preview?.previewType??this._preview?._previewType)!=="config"
        &&canvas.effects.visionSources.some(source=>source.active)
        &&!this.isFilteredOut&&!this._testCulled?.();
      if(reveal)this.detectionFilter=hatchFilter();
      return reveal;
    }
  };
}
const hatchFilter=()=>hatch??=HatchFilter?.create()??null;

/* -------------------------------------------- */
/*  Cena                                        */
/* -------------------------------------------- */

function onDrawVisibility(group){
  revealFog=group.addChild(new PIXI.LegacyGraphics().beginFill(0xffffff).drawShape(canvas.dimensions.rect).endFill());
  revealFog.visible=false;
}
function onDrawDarkness(layer){
  // O filtro nativo não tem transparência; este permite atenuar a escuridão mágica.
  const index=layer.filters?.indexOf(layer.filter)??-1,next=new PIXI.AlphaFilter();
  if(layer.filter)next.blendMode=layer.filter.blendMode;
  layer.filter=next;
  if(index>=0)layer.filters[index]=next;
}
function applyToCanvas(){
  if(revealFog&&!revealFog.destroyed)revealFog.visible=active;
  const illumination=canvas.effects?.illumination?.filter,darkness=canvas.effects?.darkness?.filter;
  if(illumination)illumination.uniforms.arkhronGMVision=active;
  if(darkness)darkness.alpha=active?.5:1;
}
function refreshCanvas(){
  if(!canvas?.ready)return;
  applyToCanvas();
  canvas.perception.update({refreshVision:true});
  // Sem fonte de visão ativa, o Foundry pode não reavaliar os tokens ocultos.
  for(const token of canvas.tokens?.placeables??[])token.renderFlags.set({refreshVisibility:true});
}

/* -------------------------------------------- */
/*  Interface                                   */
/* -------------------------------------------- */

function paintControl(root=ui.controls?.element){
  const button=root?.querySelector?.('[data-control="lighting"]');if(!button)return;
  button.classList.replace(active?"fa-regular":"fa-solid",active?"fa-solid":"fa-regular");
  button.classList.toggle("aq-gm-vision-on",active);
  if(button.dataset.aqGmVision)return;
  button.dataset.aqGmVision="1";
  button.addEventListener("contextmenu",event=>{event.preventDefault();void toggleGMVision();});
}
function onActiveChange(value){
  if(!installed)return;
  active=!!value;refreshCanvas();paintControl();
}
export async function toggleGMVision(){
  if(!installed)return;
  await game.settings.set(ID,ACTIVE,!game.settings.get(ID,ACTIVE));
}

export function registerGMVision(translate){
  tr=translate;
  game.settings.register(ID,ENABLED,{name:tr("Visão do mestre"),hint:tr("Clareia a cena, revela a névoa e mostra todos os tokens, só na tela do mestre. Atalho Ctrl+G ou botão direito no ícone de iluminação."),scope:"world",config:true,type:Boolean,default:true,requiresReload:true});
  game.settings.register(ID,ACTIVE,{scope:"client",config:false,type:Boolean,default:false,onChange:onActiveChange});
  game.keybindings.register(ID,"toggleGMVision",{
    name:tr("Ligar ou desligar a visão do mestre"),restricted:true,
    editable:[{key:"KeyG",modifiers:[foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.CONTROL]}],
    onDown:()=>{if(!installed)return false;void toggleGMVision();return true;}
  });
  Hooks.once("setup",installGMVision);
}
function installGMVision(){
  if(!game.user.isGM||!hasCanvas()||!game.settings.get(ID,ENABLED))return;
  if(originalActive()){
    Hooks.once("ready",()=>ui.notifications.warn(tr("O módulo GM Vision está ativo; a visão do mestre do QoL Essentials ficou desligada para evitar conflito.")));
    return;
  }
  installed=true;active=game.settings.get(ID,ACTIVE);
  HatchFilter=createHatchFilter(foundry.canvas.rendering.filters.AbstractBaseFilter,game.release.generation);
  CONFIG.Token.objectClass=extendToken(CONFIG.Token.objectClass);
  CONFIG.Canvas.visualEffectsMaskingFilter=extendMaskingFilter(CONFIG.Canvas.visualEffectsMaskingFilter);
  Hooks.on("drawCanvasVisibility",onDrawVisibility);
  Hooks.on("drawCanvasDarknessEffects",onDrawDarkness);
  Hooks.on("sightRefresh",applyToCanvas);
  Hooks.on("renderSceneControls",(_app,element)=>paintControl(element));
}
