/*
 * @Author: dgflash
 * @Date: 2021-07-03 16:13:17
 * @LastEditors: dgflash
 * @LastEditTime: 2022-08-05 18:25:56
 */
import { _decorator } from 'cc';
import { ecs, oops, Root } from './oops/OopsBridge';
import { Account } from './game/account/Account';
import { smc } from './game/common/SingletonModuleComp';
import { UIConfigData } from './game/common/config/GameUIConfig';
import { Initialize } from './game/initialize/Initialize';
import { M0ForgeRuntimePanel } from './game/forge/M0ForgeRuntimePanel';
import { MobilePrototypeApp } from './game/mobile/MobilePrototypeApp';

const { ccclass, property } = _decorator;

@ccclass('Main')
export class Main extends Root {
    start() {
    }

    protected run() {
        smc.initialize = ecs.getEntity<Initialize>(Initialize);
        smc.account = ecs.getEntity<Account>(Account);
        if (shouldUseMobilePrototypeApp()) {
            this.node.addComponent(MobilePrototypeApp);
            return;
        }
        this.node.addComponent(M0ForgeRuntimePanel);
    }

    protected initGui() {
        oops.gui.init(UIConfigData);
    }

    // protected initEcsSystem() {
    //     oops.ecs.add(new EcsInitializeSystem());
    // }
}

function shouldUseMobilePrototypeApp(): boolean {
    const search = (globalThis as { location?: { search?: string } }).location?.search ?? "";
    return search.includes("e2e=1") || search.includes("prototype=1");
}
