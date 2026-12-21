import {canStartHttpServer, loadConfigurationFile} from "@/utils/config";
import {initDatabase} from "@/utils/db";
import {startHTTPServer} from "@/httpServer";
import {initAMQP} from "@/utils/mq";

loadConfigurationFile()
    .then(initDatabase)
    .then(initAMQP)
    .then(() => canStartHttpServer() && startHTTPServer())
    .catch((_e) => {
        //TODO: log
        console.error(_e)
        throw new Error('Unable to start notify-mq')
    })

