import { Chain, chain, gt, let as gfqlLet, n, remote, validateAst, type AstJson, type GFQLChain } from '@graphistry/js-upload-api/gfql';
const gfqlOperation: AstJson = chain([n({ age: gt(21) })]).to_json();
const gfqlBindings = gfqlLet({ people: n() }).toJSON();
const gfqlRemote = remote('dataset').to_json();
const gfqlChain: Chain = new Chain([n()]);
const builtChain: GFQLChain = chain([n()]);
validateAst(gfqlOperation);
void [gfqlBindings, gfqlRemote, gfqlChain, builtChain];
