import { Document, model, Schema, Types } from "mongoose";

interface IBlog {
  title: string;
  content: string;
  author: Types.ObjectId;
  status: "draft" | "published";
}

interface IBlogDoc extends IBlog, Document {
  publish(): Promise<IBlogDoc>;
  isPublished(): boolean;
}
const blogSchema = new Schema<IBlog>(
  {
    title: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  },
);

blogSchema.methods.publish = async function () {
  this.status = "published";
  await this.save();
  return this;
};

blogSchema.methods.isPublished = function () {
  return this.status === "published";
};

const Blog = model<IBlog>("Blog", blogSchema);

export { Blog };
