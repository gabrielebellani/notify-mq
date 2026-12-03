import {canStartHttpServer, loadConfigurationFile} from "@/utils/config";
import {initDatabase} from "@/utils/db";
import {startHTTPServer} from "@/httpServer";

loadConfigurationFile()
    .then(initDatabase)
    .then(() => canStartHttpServer() && startHTTPServer())
    .catch((_e) => {
        //TODO: log
        console.error(_e)
        throw new Error('Unable to start notify-mq')
    })

