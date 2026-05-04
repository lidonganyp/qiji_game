/*
 * @Author: dgflash
 * @Date: 2021-07-03 16:13:17
 * @LastEditors: dgflash
 * @LastEditTime: 2022-08-05 18:25:56
 */
import { _decorator, director, profiler } from 'cc';
import { DEBUG } from 'cc/env';
import { ecs, oops, Root } from './oops/OopsBridge';
import { Account } from './game/account/Account';
import { smc } from './game/common/SingletonModuleComp';
import { UIConfigData } from './game/common/config/GameUIConfig';
import { M0ForgeRuntimePanel } from './game/forge/M0ForgeRuntimePanel';
import { Initialize } from './game/initialize/Initialize';

const { ccclass, property } = _decorator;

@ccclass('Main')
export class Main extends Root {
    start() {
        if (DEBUG) profiler.showStats();
        this.fixSkybox();
        this.node.addComponent(M0ForgeRuntimePanel);
    }

    private fixSkybox() {
        const scene = director.getScene();
        if (scene) {
            const globals = scene.globals;
            if (globals && globals.skybox) {
                globals.skybox.envLightingType = 3;
                globals.skybox.enabled = false;
            }
        }
    }

    protected run() {
        smc.initialize = ecs.getEntity<Initialize>(Initialize);
        smc.account = ecs.getEntity<Account>(Account);
    }

    protected initGui() {
        oops.gui.init(UIConfigData);
    }

    // protected initEcsSystem() {
    //     oops.ecs.add(new EcsInitializeSystem());
    // }
}
