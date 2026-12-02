import express from 'express';
import {loadConfigurationFile} from "@/utils/config";
import {initDatabase} from "@/utils/db";
import {startHTTPServer} from "@/httpServer";

loadConfigurationFile()
    .then(initDatabase)
    .then(startHTTPServer)
    .catch((_e) => {
        //TODO: log
        console.error(_e)
        throw new Error('Unable to start notify-mq')
    })

