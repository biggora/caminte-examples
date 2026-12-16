/**
 *  Task schema
 *
 *  Created by create model script
 *  App based on CaminteJS
 *  CaminteJS homepage http://www.camintejs.com
 *  WIKI: https://github.com/biggora/caminte/wiki
 **/

/**
 *  Define Task Model
 *  @param {Object} schema
 *  @return {Object}
 **/
module.exports = function (schema) {
  var Task = schema.define('task', {
    title: { type: String },
    completed: { type: Boolean, default: false },
    projectId: { type: Number },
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

  Task.validatesPresenceOf('title');
  Task.validatesLengthOf('title', { max: 200 });

  return Task;
};
