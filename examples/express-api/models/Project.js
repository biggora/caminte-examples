/**
 *  Project schema
 *
 *  Created by create model script
 *  App based on CaminteJS
 *  CaminteJS homepage http://www.camintejs.com
 *  WIKI: https://github.com/biggora/caminte/wiki
 **/

/**
 *  Define Project Model
 *  @param {Object} schema
 *  @return {Object}
 **/
module.exports = function (schema) {
  var Project = schema.define('project', {
    name: { type: String },
    description: { type: schema.Text },
    createdAt: {
      type: Date,
      default: function () {
        return new Date();
      },
    },
  });

  /**
   * Define Indices and Primary Keys help page
   * https://github.com/biggora/caminte/wiki/Defining-a-Model#define-indices
   * Setup Relationships and Validations help page
   * https://github.com/biggora/caminte/wiki/Setup-Relationships-&-Validations#setup-validations
   **/

  Project.validatesPresenceOf('name');
  Project.validatesLengthOf('name', { max: 100 });
  Project.validatesLengthOf('description', { max: 500, allowBlank: true });

  return Project;
};
