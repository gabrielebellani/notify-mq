import Handlebars from "handlebars";

export function fill(template: string, bag: object) {
    return new Template(template).compile().fill(bag)
}


export class Template {

    private compiledTemplate?: HandlebarsTemplateDelegate
    private filledTemplate?: string

    constructor(private rawTemplate: string) {}

    public compile() {
        this.compiledTemplate = Handlebars.compile(this.rawTemplate)
        return this
    }

    public fill(bag: object | null) {
        if (!this.compiledTemplate) {
            throw new Error('Unable to fill a raw template')
        }

        this.filledTemplate = this.compiledTemplate(bag)
        return this
    }

    public toString() {
        return this.filledTemplate ?? ''
    }
}